import { NextResponse } from "next/server";
import { buildReceipt } from "@/lib/receipt";

export const dynamic = "force-dynamic";

/** The full public receipt: config, fingerprint, counts, stats, guardrails, decision, log. */
export async function GET() {
  return NextResponse.json(await buildReceipt(), { headers: { "Cache-Control": "no-store" } });
}
