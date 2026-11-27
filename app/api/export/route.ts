import { CHANNEL_LABELS, SHARE_CHANNELS, VARIANTS } from "@/lib/experiment";
import { buildReceipt } from "@/lib/receipt";

export const dynamic = "force-dynamic";

/** Raw aggregate counts as CSV, so anyone can redo the analysis in a spreadsheet. No visitor IDs. */
export async function GET() {
  const r = await buildReceipt();
  const rows: (string | number)[][] = [
    ["section", "variant", "key", "value"],
    ["receipt", "all", "fingerprint", r.fingerprint],
    ["receipt", "all", "integrity", r.integrity],
    ["receipt", "all", "decision", r.decision.status],
    ["funnel", "all", "quiz_started", r.counts.started],
  ];
  for (const v of r.stats.variants) {
    rows.push(
      ["variant", v.key, "saw_result", v.exposed],
      ["variant", v.key, "shared", v.converted],
      ["variant", v.key, "share_rate", v.rate.toFixed(4)],
      ["variant", v.key, "referred_visits", v.secondary],
      ["variant", v.key, "prob_beats_control", v.probBeatsControl === null ? "" : v.probBeatsControl.toFixed(4)],
      ["variant", v.key, "prob_best", v.probBest.toFixed(4)],
    );
  }
  for (const v of VARIANTS) {
    for (const c of SHARE_CHANNELS) rows.push(["channel", v, CHANNEL_LABELS[c], r.counts.channels[v][c]]);
  }
  for (const d of r.counts.daily) {
    for (const v of VARIANTS) rows.push(["daily", v, `${d.day} saw_result`, d.exposed[v]], ["daily", v, `${d.day} shared`, d.shared[v]]);
  }
  rows.push(["srm", "all", "chi_square", r.stats.srm.chiSquare.toFixed(4)], ["srm", "all", "p_value", r.stats.srm.pValue.toFixed(6)]);
  for (const g of r.guardrails) rows.push(["guardrail", g.variant ?? "all", g.id, g.tripped ? "tripped" : "ok"]);

  const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="vice-check-receipt.csv"',
      "Cache-Control": "no-store",
    },
  });
}
