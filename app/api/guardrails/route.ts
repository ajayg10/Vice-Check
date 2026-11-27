import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { runGuardrails } from "@/lib/receipt";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? new URL(request.url).searchParams.get("secret") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Run the guardrails on demand. Events already trigger them (at most every two minutes); this endpoint lets
 * an external scheduler (Vercel Cron, GitHub Actions, cron-job.org) check even when traffic is quiet.
 * Requires CRON_SECRET as a Bearer token or ?secret=.
 */
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { tripped, acted } = await runGuardrails("scheduled check");
  return NextResponse.json({ tripped: tripped.map((g) => g.id), acted });
}
