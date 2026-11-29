import { describe, expect, it } from "vitest";
import { RECEIPT } from "@/lib/experiment";
import { decide } from "@/receipts/decision";
import { evaluateGuardrails } from "@/receipts/guardrails";
import { fingerprint, stableStringify } from "@/receipts/hash";
import { computeStats } from "@/receipts/stats";

// Derived from the plan so the tests keep working if the window moves.
const DURING = new Date(new Date(RECEIPT.preRegistration.window.start).getTime() + 60 * 60 * 1000);
const AFTER = new Date(new Date(RECEIPT.preRegistration.window.end).getTime() + 24 * 60 * 60 * 1000);

function receipt(data: Record<string, [exposed: number, converted: number, secondary?: number]>, now = DURING) {
  const stats = computeStats(
    Object.entries(data).map(([key, [exposed, converted, secondary = 0]]) => ({ key, exposed, converted, secondary })),
    RECEIPT.plannedSplit,
  );
  const guardrails = evaluateGuardrails(stats, RECEIPT);
  return { stats, guardrails, decision: decide(stats, guardrails, RECEIPT, now) };
}

describe("guardrails", () => {
  it("stay quiet on healthy data", () => {
    const { guardrails } = receipt({ control: [170, 17], tag_friend: [165, 25], ready_card: [165, 20] });
    expect(guardrails.every((g) => !g.tripped)).toBe(true);
  });

  it("trip on a sample ratio mismatch", () => {
    const { guardrails, decision } = receipt({ control: [400, 40], tag_friend: [100, 10], ready_card: [100, 10] });
    expect(guardrails.find((g) => g.id === "srm")?.tripped).toBe(true);
    expect(decision.status).toBe("blocked");
  });

  it("ignore a lopsided split while the sample is tiny", () => {
    const { guardrails } = receipt({ control: [10, 1], tag_friend: [2, 0], ready_card: [3, 0] });
    expect(guardrails.find((g) => g.id === "srm")?.tripped).toBe(false);
  });

  it("trip when a version can't convert at all (a likely bug)", () => {
    const { guardrails } = receipt({ control: [60, 9], tag_friend: [58, 0], ready_card: [59, 8] });
    const broken = guardrails.find((g) => g.id === "broken_variant");
    expect(broken?.tripped).toBe(true);
    expect(broken?.variant).toBe("tag_friend");
  });
});

describe("decision rule", () => {
  it("keeps collecting below the minimum sample", () => {
    expect(receipt({ control: [10, 1], tag_friend: [10, 5], ready_card: [10, 2] }).decision.status).toBe("collecting");
  });

  it("recommends shipping a clear winner", () => {
    const { decision } = receipt({ control: [300, 30, 15], tag_friend: [290, 70, 40], ready_card: [295, 33, 16] });
    expect(decision.status).toBe("ship");
    expect(decision.candidate).toBe("tag_friend");
  });

  it("refuses to ship a winner whose shares reach fewer friends", () => {
    const { decision } = receipt({ control: [300, 30, 60], tag_friend: [290, 70, 10], ready_card: [295, 33, 50] });
    expect(decision.status).toBe("collecting");
    expect(decision.checks.find((c) => c.label.includes("referred_visit"))?.pass).toBe(false);
  });

  it("keeps control when the window ends without a clear winner", () => {
    expect(receipt({ control: [200, 20], tag_friend: [200, 22], ready_card: [200, 19] }, AFTER).decision.status).toBe("keep_control");
  });
});

describe("fingerprint", () => {
  it("does not depend on key order", () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: 3 } })).toBe(stableStringify({ a: { c: 3, d: 2 }, b: 1 }));
  });

  it("changes when the plan is edited", async () => {
    const base = { preRegistration: RECEIPT.preRegistration, decision: RECEIPT.decision, guardrails: RECEIPT.guardrails };
    const edited = { ...base, decision: { ...RECEIPT.decision, minProbBeatControl: 0.8 } };
    const [a, b, c] = await Promise.all([fingerprint(base), fingerprint({ ...base }), fingerprint(edited)]);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });
});
