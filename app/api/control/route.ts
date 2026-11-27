import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { isVariant, KILL_SWITCH_FLAG, RECEIPT, SHIP_FLAGS } from "@/lib/experiment";
import { admin, buildReceipt, runGuardrails } from "@/lib/receipt";
import { appendLog, clearOnce, readPreRegLock, resetData } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * The human side of the loop. Guardrails act on their own (safety); shipping a winner always needs a person
 * with ADMIN_TOKEN to approve it here, and every action lands in the public decision log.
 */

function authorized(request: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return false;
  const a = Buffer.from(request.headers.get("x-admin-token") ?? "");
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

const deny = () =>
  NextResponse.json(
    { error: process.env.ADMIN_TOKEN ? "wrong admin token" : "ADMIN_TOKEN is not set on the server" },
    { status: 401 },
  );

/** Live state of the control flags, read from Flagsmith. */
export async function GET(request: Request) {
  if (!authorized(request)) return deny();
  if (!admin.configured) return NextResponse.json({ adminConfigured: false, flags: {} });
  const names = [KILL_SWITCH_FLAG, ...Object.values(SHIP_FLAGS)];
  const flags: Record<string, { enabled: boolean } | { error: string }> = {};
  await Promise.all(
    names.map(async (name) => {
      try {
        flags[name] = { enabled: (await admin.getFeatureState(name)).enabled };
      } catch (error) {
        flags[name] = { error: (error as Error).message };
      }
    }),
  );
  return NextResponse.json({ adminConfigured: true, flags });
}

type Body = { action?: string; variant?: string; force?: boolean; reason?: string };

export async function POST(request: Request) {
  if (!authorized(request)) return deny();
  const body = (await request.json().catch(() => ({}))) as Body;
  const at = () => new Date().toISOString();

  if (body.action === "run_guardrails") {
    const result = await runGuardrails("manual check");
    return NextResponse.json({ ok: true, tripped: result.tripped.map((g) => g.id), acted: result.acted });
  }

  // Clear smoke-test data before launch. Refused once the plan is locked, so real results can't be wiped quietly.
  if (body.action === "reset_data") {
    if (await readPreRegLock()) {
      return NextResponse.json({ error: "The experiment has started (plan locked), so its data can't be reset." }, { status: 409 });
    }
    const removed = await resetData();
    await appendLog({ at: at(), actor: "human", action: "reset_data", detail: `Cleared pre-launch test data (${removed} keys) before the experiment window opened.`, applied: true });
    return NextResponse.json({ ok: true, removed });
  }

  if (!admin.configured) {
    return NextResponse.json({ error: "FLAGSMITH_ADMIN_API_KEY is not set, so flags can't be changed from here." }, { status: 400 });
  }

  const reason = (body.reason ?? "").trim().slice(0, 300);
  try {
    switch (body.action) {
      case "ship": {
        if (!isVariant(body.variant) || body.variant === "control") {
          return NextResponse.json({ error: "Pick a challenger to ship (to keep control, just conclude the experiment)." }, { status: 400 });
        }
        const receipt = await buildReceipt();
        const recommended = receipt.decision.status === "ship" && receipt.decision.candidate === body.variant;
        if (!recommended && (!body.force || reason.length < 10)) {
          return NextResponse.json(
            { error: "The pre-registered rule does not recommend this. To ship anyway, confirm and write a reason (10+ characters); it will be public." },
            { status: 409 },
          );
        }
        // Turn off any other ship flag first, so exactly one version is shipped.
        for (const [v, flag] of Object.entries(SHIP_FLAGS)) if (v !== body.variant) await admin.setEnabled(flag, false);
        await admin.setEnabled(SHIP_FLAGS[body.variant], true);
        await appendLog({
          at: at(),
          actor: "human",
          action: `ship ${body.variant}`,
          detail: recommended
            ? `Approved the recommended winner. Everyone now sees ${body.variant}.${reason ? ` Note: ${reason}` : ""}`
            : `Shipped AGAINST the pre-registered recommendation (${receipt.decision.status}). Reason: ${reason}`,
          applied: true,
        });
        break;
      }
      case "unship": {
        for (const flag of Object.values(SHIP_FLAGS)) await admin.setEnabled(flag, false);
        await appendLog({ at: at(), actor: "human", action: "unship", detail: `All ship flags off; the experiment serves versions again.${reason ? ` Reason: ${reason}` : ""}`, applied: true });
        break;
      }
      case "kill_on": {
        await admin.setEnabled(RECEIPT.killSwitchFlag, true);
        await appendLog({ at: at(), actor: "human", action: "kill_switch_on", detail: `Everyone sees control.${reason ? ` Reason: ${reason}` : ""}`, applied: true });
        break;
      }
      case "kill_off": {
        await admin.setEnabled(RECEIPT.killSwitchFlag, false);
        // A guardrail that is still tripped stays "already handled" until it recovers, so it won't
        // immediately undo a person's decision to resume.
        await appendLog({ at: at(), actor: "human", action: "kill_switch_off", detail: `Experiment resumed.${reason ? ` Reason: ${reason}` : ""}`, applied: true });
        break;
      }
      case "reset_guardrails": {
        await clearOnce("guardrail:srm");
        await clearOnce("guardrail:broken_variant");
        await appendLog({ at: at(), actor: "human", action: "reset_guardrails", detail: `Guardrails re-armed.${reason ? ` Reason: ${reason}` : ""}`, applied: true });
        break;
      }
      default:
        return NextResponse.json({ error: "unknown action" }, { status: 400 });
    }
  } catch (error) {
    await appendLog({ at: at(), actor: "human", action: `${body.action} (failed)`, detail: (error as Error).message, applied: false });
    return NextResponse.json({ error: (error as Error).message }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
