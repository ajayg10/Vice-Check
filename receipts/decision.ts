import type { Decision, DecisionCheck, ExperimentStats, GuardrailResult, ReceiptConfig } from "./types";

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/**
 * Applies the pre-registered decision rule to the numbers. The result is a recommendation:
 * shipping still needs a human to approve it.
 */
export function decide(
  stats: ExperimentStats,
  guardrails: GuardrailResult[],
  config: ReceiptConfig,
  now: Date = new Date(),
): Decision {
  const policy = config.decision;
  const [control, ...challengers] = stats.variants;
  const label = (key: string) => config.variants.find((v) => v.key === key)?.label ?? key;

  const leader = challengers.reduce<(typeof challengers)[number] | null>(
    (best, v) => (!best || (v.probBeatsControl ?? 0) > (best.probBeatsControl ?? 0) ? v : best),
    null,
  );
  const ended = now >= new Date(config.preRegistration.window.end);
  const tripped = guardrails.filter((g) => g.tripped);

  const checks: DecisionCheck[] = [
    {
      label: "Guardrails healthy",
      pass: tripped.length === 0,
      detail: tripped.length ? tripped.map((g) => g.label).join(", ") + " tripped" : "No guardrail tripped",
    },
    {
      label: `At least ${policy.minExposedPerVariant} visitors in every version`,
      pass: stats.variants.every((v) => v.exposed >= policy.minExposedPerVariant),
      detail: stats.variants.map((v) => `${v.key}: ${v.exposed}`).join(", "),
    },
    {
      label: `Best challenger beats control with ≥ ${pct(policy.minProbBeatControl)} probability`,
      pass: Boolean(leader && (leader.probBeatsControl ?? 0) >= policy.minProbBeatControl),
      detail: leader ? `${leader.key}: ${pct(leader.probBeatsControl ?? 0)}` : "No challenger",
    },
  ];
  if (policy.secondaryMustNotDrop && config.preRegistration.secondaryMetric) {
    checks.push({
      label: `${config.preRegistration.secondaryMetric.event} not lower than control`,
      pass: Boolean(leader && leader.secondaryPerExposed >= control.secondaryPerExposed),
      detail: leader
        ? `${leader.key}: ${leader.secondaryPerExposed.toFixed(3)} vs control ${control.secondaryPerExposed.toFixed(3)} per visitor`
        : "No challenger",
    });
  }

  if (tripped.length) {
    return {
      status: "blocked",
      candidate: leader?.key ?? null,
      summary: "A guardrail tripped, so the data can't be trusted until the cause is fixed.",
      checks,
    };
  }

  const enoughData = checks[1].pass;
  if (checks.every((c) => c.pass) && leader) {
    return {
      status: "ship",
      candidate: leader.key,
      summary: `${label(leader.key)} meets every pre-registered condition. Recommend shipping it (needs human approval).`,
      checks,
    };
  }
  if (ended) {
    return {
      status: "keep_control",
      candidate: leader?.key ?? null,
      summary: "The window has ended and no challenger met every condition, so the rule says keep control.",
      checks,
    };
  }
  return {
    status: "collecting",
    candidate: leader?.key ?? null,
    summary: enoughData
      ? `Not decided yet. ${leader ? `${label(leader.key)} leads with ${pct(leader.probBeatsControl ?? 0)} to beat control.` : ""}`
      : "Still collecting the minimum number of visitors per version.",
    checks,
  };
}
