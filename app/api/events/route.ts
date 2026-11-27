import { after, NextResponse } from "next/server";
import { isCharacterId } from "@/lib/characters";
import { EVENTS, isShareChannel, isVariant, type EventName } from "@/lib/experiment";
import { lockIfStarted, runGuardrails } from "@/lib/receipt";
import { acquire, allowRequest, recordEvent } from "@/lib/store";

const ALLOWED = new Set<string>(Object.values(EVENTS));
const VISITOR_RE = /^v_[A-Za-z0-9-]{8,64}$/;

function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

export async function POST(request: Request) {
  if (!(await allowRequest(clientIp(request)).catch(() => true))) {
    return NextResponse.json({ error: "slow down" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const { visitorId, variant, event, character, channel } = body;
  if (typeof visitorId !== "string" || !VISITOR_RE.test(visitorId)) {
    return NextResponse.json({ error: "invalid visitorId" }, { status: 400 });
  }
  if (typeof event !== "string" || !ALLOWED.has(event)) {
    return NextResponse.json({ error: "invalid event" }, { status: 400 });
  }
  // quiz_started happens before the visitor has a variant; everything else must name one.
  const bucket = event === EVENTS.quizStarted ? "all" : isVariant(variant) ? variant : null;
  if (!bucket) return NextResponse.json({ error: "invalid variant" }, { status: 400 });

  try {
    await recordEvent({
      visitorId,
      bucket,
      event: event as EventName,
      character: typeof character === "string" && isCharacterId(character) ? character : undefined,
      channel: isShareChannel(channel) ? channel : undefined,
    });
  } catch (error) {
    console.error("[vice-check] failed to record event", error);
    return NextResponse.json({ error: "store unavailable" }, { status: 503 });
  }

  // After the response: lock the pre-registration and check guardrails (at most once every two minutes).
  after(async () => {
    try {
      await lockIfStarted();
      if (await acquire("guardrails", 120)) await runGuardrails("new events");
    } catch (error) {
      console.error("[vice-check] guardrail check failed", error);
    }
  });

  return NextResponse.json({ ok: true });
}
