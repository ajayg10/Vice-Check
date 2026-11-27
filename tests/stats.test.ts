import { describe, expect, it } from "vitest";
import { computeStats, srmCheck } from "@/receipts/stats";

const SPLIT = { control: 0.34, tag_friend: 0.33, ready_card: 0.33 };

function stats(data: Record<string, [exposed: number, converted: number, secondary?: number]>) {
  return computeStats(
    Object.entries(data).map(([key, [exposed, converted, secondary = 0]]) => ({ key, exposed, converted, secondary })),
    SPLIT,
  );
}

describe("computeStats", () => {
  it("reports no preference when there is no data", () => {
    const s = stats({ control: [0, 0], tag_friend: [0, 0], ready_card: [0, 0] });
    expect(s.totalExposed).toBe(0);
    for (const v of s.variants.slice(1)) expect(v.probBeatsControl).toBeCloseTo(0.5, 1);
  });

  it("finds a clearly better version", () => {
    const s = stats({ control: [300, 30], tag_friend: [300, 75], ready_card: [300, 33] });
    const b = s.variants.find((v) => v.key === "tag_friend")!;
    expect(b.probBeatsControl).toBeGreaterThan(0.99);
    expect(b.probBest).toBeGreaterThan(0.95);
    expect(b.rate).toBeCloseTo(0.25);
  });

  it("stays unsure when versions are equal", () => {
    const s = stats({ control: [200, 20], tag_friend: [200, 20], ready_card: [200, 20] });
    for (const v of s.variants.slice(1)) {
      expect(v.probBeatsControl).toBeGreaterThan(0.35);
      expect(v.probBeatsControl).toBeLessThan(0.65);
    }
  });

  it("gives the same answer for the same counts (seeded)", () => {
    const a = stats({ control: [120, 10], tag_friend: [118, 16], ready_card: [121, 13] });
    const b = stats({ control: [120, 10], tag_friend: [118, 16], ready_card: [121, 13] });
    expect(a.variants).toEqual(b.variants);
  });

  it("never reports a rate above 100%", () => {
    const s = stats({ control: [5, 9], tag_friend: [0, 3], ready_card: [1, 1] });
    for (const v of s.variants) expect(v.rate).toBeLessThanOrEqual(1);
  });

  it("puts the interval around the observed rate", () => {
    const s = stats({ control: [400, 40], tag_friend: [400, 40], ready_card: [400, 40] });
    const [lo, hi] = s.variants[0].interval;
    expect(lo).toBeLessThan(0.1);
    expect(hi).toBeGreaterThan(0.1);
  });
});

describe("srmCheck", () => {
  it("passes a split that matches the plan", () => {
    expect(srmCheck({ control: 340, tag_friend: 330, ready_card: 330 }, SPLIT).pValue).toBeGreaterThan(0.5);
  });

  it("catches a broken split", () => {
    expect(srmCheck({ control: 500, tag_friend: 250, ready_card: 250 }, SPLIT).pValue).toBeLessThan(0.001);
  });

  it("matches the exact chi-square tail for 2 degrees of freedom", () => {
    const r = srmCheck({ control: 400, tag_friend: 300, ready_card: 300 }, SPLIT);
    expect(r.df).toBe(2);
    expect(r.pValue).toBeCloseTo(Math.exp(-r.chiSquare / 2), 6);
  });

  it("works for a two-way test (1 degree of freedom)", () => {
    // chi-square 3.841 is the 5% critical value for df = 1.
    const r = srmCheck({ a: 531, b: 469 }, { a: 0.5, b: 0.5 });
    expect(r.df).toBe(1);
    expect(r.chiSquare).toBeCloseTo(3.844, 2);
    expect(r.pValue).toBeCloseTo(0.05, 2);
  });
});
