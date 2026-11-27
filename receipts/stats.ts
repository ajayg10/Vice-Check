import type { ExperimentStats, SrmCheck, VariantCounts, VariantStats } from "./types";

/**
 * Bayesian read of a conversion experiment.
 * Each variant's rate gets a Beta(1, 1) prior; win probabilities come from Monte Carlo draws with a
 * seeded RNG, so the same counts always give the same numbers.
 */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(rand: () => number): number {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Marsaglia–Tsang gamma sampler; shapes are always >= 1 with a Beta(1, 1) prior.
function gamma(shape: number, rand: () => number): number {
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number;
    let v: number;
    do {
      x = normal(rand);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rand();
    if (u < 1 - 0.0331 * x ** 4) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

function beta(a: number, b: number, rand: () => number): number {
  const x = gamma(a, rand);
  return x / (x + gamma(b, rand));
}

/** Regularized upper incomplete gamma Q(s, x), for the chi-square p-value with any df. */
function gammaQ(s: number, x: number): number {
  if (x <= 0) return 1;
  const lnGamma = (z: number): number => {
    const g = [676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406, 12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
    z -= 1;
    let a = 0.9999999999998099;
    const t = z + 7.5;
    for (let i = 0; i < 8; i++) a += g[i] / (z + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
  };
  if (x < s + 1) {
    // Series for P, then Q = 1 - P.
    let sum = 1 / s;
    let term = sum;
    for (let n = 1; n < 500; n++) {
      term *= x / (s + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-12) break;
    }
    return 1 - sum * Math.exp(-x + s * Math.log(x) - lnGamma(s));
  }
  // Continued fraction for Q.
  let b = x + 1 - s;
  let c = 1e300;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 500; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c;
    if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-12) break;
  }
  return Math.exp(-x + s * Math.log(x) - lnGamma(s)) * h;
}

/** Chi-square test of the observed split against the planned split. */
export function srmCheck(exposed: Record<string, number>, plannedSplit: Record<string, number>): SrmCheck {
  const keys = Object.keys(plannedSplit);
  const total = keys.reduce((s, k) => s + (exposed[k] ?? 0), 0);
  const df = Math.max(1, keys.length - 1);
  if (!total) return { chiSquare: 0, df, pValue: 1 };
  const chiSquare = keys.reduce((s, k) => {
    const expected = total * plannedSplit[k];
    return expected > 0 ? s + ((exposed[k] ?? 0) - expected) ** 2 / expected : s;
  }, 0);
  return { chiSquare, df, pValue: Math.min(1, Math.max(0, gammaQ(df / 2, chiSquare / 2))) };
}

/** The first entry in `counts` is the control. */
export function computeStats(counts: VariantCounts[], plannedSplit: Record<string, number>, draws = 20000): ExperimentStats {
  const base = counts.map((c) => ({
    ...c,
    // A conversion can't happen without an exposure; clamp so a lost exposure can't push a rate over 100%.
    converted: Math.min(c.converted, c.exposed),
  }));

  const rand = mulberry32(base.reduce((s, b) => (s * 31 + b.exposed * 7 + b.converted) | 0, 17));
  const samples = base.map(({ exposed, converted }) =>
    Float64Array.from({ length: draws }, () => beta(1 + converted, 1 + exposed - converted, rand)),
  );

  const beatsControl = base.map(() => 0);
  const best = base.map(() => 0);
  for (let i = 0; i < draws; i++) {
    let bestIdx = 0;
    for (let k = 0; k < base.length; k++) {
      if (k > 0 && samples[k][i] > samples[0][i]) beatsControl[k]++;
      if (samples[k][i] > samples[bestIdx][i]) bestIdx = k;
    }
    best[bestIdx]++;
  }

  const variants: VariantStats[] = base.map((b, k) => {
    const sorted = Float64Array.from(samples[k]).sort();
    return {
      ...b,
      rate: b.exposed ? b.converted / b.exposed : 0,
      secondaryPerExposed: b.exposed ? b.secondary / b.exposed : 0,
      probBeatsControl: k === 0 ? null : beatsControl[k] / draws,
      probBest: best[k] / draws,
      interval: [sorted[Math.floor(draws * 0.025)], sorted[Math.floor(draws * 0.975)]],
    };
  });

  const exposedByKey = Object.fromEntries(base.map((b) => [b.key, b.exposed]));
  return {
    variants,
    totalExposed: base.reduce((s, b) => s + b.exposed, 0),
    srm: srmCheck(exposedByKey, plannedSplit),
  };
}
