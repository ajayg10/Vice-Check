import {
  computeStats,
  decide,
  evaluateGuardrails,
  fingerprint,
  FlagsmithAdmin,
  type Decision,
  type ExperimentStats,
  type GuardrailResult,
  type LogEntry,
  type ReceiptConfig,
} from "@/receipts";
import { EVENTS, RECEIPT, VARIANTS } from "./experiment";
import { appendLog, clearOnce, lockPreRegistration, markOnce, readCounts, readLog, readPreRegLock, type Counts, type PreRegLock } from "./store";

/** Server-only glue between this app's event store and the Receipts kit. */

export const admin = new FlagsmithAdmin(
  process.env.FLAGSMITH_ADMIN_API_KEY ?? "",
  process.env.NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID ?? "",
  process.env.FLAGSMITH_API_URL || undefined,
);

export type Receipt = {
  config: ReceiptConfig;
  fingerprint: string;
  lock: PreRegLock;
  /** "matches" | "changed" | "not_locked" (no event inside the window yet). */
  integrity: "matches" | "changed" | "not_locked";
  counts: Counts;
  stats: ExperimentStats;
  guardrails: GuardrailResult[];
  decision: Decision;
  log: LogEntry[];
  adminConfigured: boolean;
  generatedAt: string;
};

export async function currentFingerprint(): Promise<string> {
  return fingerprint({ preRegistration: RECEIPT.preRegistration, decision: RECEIPT.decision, guardrails: RECEIPT.guardrails });
}

/** Lock the pre-registration on the first event inside the window (smoke tests before launch don't lock it). */
export async function lockIfStarted(): Promise<void> {
  if (new Date() < new Date(RECEIPT.preRegistration.window.start)) return;
  await lockPreRegistration(await currentFingerprint());
}

export async function buildReceipt(): Promise<Receipt> {
  const [counts, lock, log, fp] = await Promise.all([readCounts(), readPreRegLock(), readLog(), currentFingerprint()]);
  const stats = computeStats(
    VARIANTS.map((v) => ({
      key: v,
      exposed: counts.byVariant[v][EVENTS.exposed],
      converted: counts.byVariant[v][EVENTS.shareClicked],
      secondary: counts.byVariant[v][EVENTS.referredVisit],
    })),
    RECEIPT.plannedSplit,
  );
  const guardrails = evaluateGuardrails(stats, RECEIPT);
  return {
    config: RECEIPT,
    fingerprint: fp,
    lock,
    integrity: !lock ? "not_locked" : lock.fingerprint === fp ? "matches" : "changed",
    counts,
    stats,
    guardrails,
    decision: decide(stats, guardrails, RECEIPT),
    log,
    adminConfigured: admin.configured,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * The automatic safety net. When a guardrail trips, turn the kill switch on through the Flagsmith API
 * (everyone goes back to control) and write it to the public log. Fires once per trip.
 */
export async function runGuardrails(trigger: string): Promise<{ tripped: GuardrailResult[]; acted: boolean }> {
  const receipt = await buildReceipt();
  const tripped = receipt.guardrails.filter((g) => g.tripped);

  // A guardrail that recovered can fire again next time.
  for (const g of receipt.guardrails.filter((g) => !g.tripped)) await clearOnce(`guardrail:${g.id}`);
  if (!tripped.length) return { tripped, acted: false };

  let acted = false;
  for (const g of tripped) {
    if (!(await markOnce(`guardrail:${g.id}`))) continue;
    acted = true;
    const detail = `${g.label} tripped (${trigger}): ${g.detail}`;
    if (!admin.configured) {
      await appendLog({ at: new Date().toISOString(), actor: "guardrail", action: "kill_switch_on (dry run)", detail: `${detail} Admin API not configured, so the kill switch was not changed.`, applied: false });
      continue;
    }
    try {
      await admin.setEnabled(RECEIPT.killSwitchFlag, true);
      await appendLog({ at: new Date().toISOString(), actor: "guardrail", action: "kill_switch_on", detail: `${detail} Everyone now sees control.`, applied: true });
    } catch (error) {
      await appendLog({ at: new Date().toISOString(), actor: "guardrail", action: "kill_switch_on (failed)", detail: `${detail} ${(error as Error).message}`, applied: false });
    }
  }
  return { tripped, acted };
}
