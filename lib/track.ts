"use client";

import type { CharacterId } from "./characters";
import type { EventName, ShareChannel, Variant } from "./experiment";
import { trackFlagsmithEvent } from "./flagsmith";
import { getVisitorId } from "./visitor";

/**
 * Record an event in both places: Flagsmith (which decides the winner) and our public audit log.
 * Events before the exposure (quiz_started) have no variant yet and go to the "all" bucket.
 */
export function track(
  event: EventName,
  variant: Variant | null,
  extra: { character?: CharacterId; channel?: ShareChannel } = {},
) {
  void trackFlagsmithEvent(event);
  const body = JSON.stringify({ visitorId: getVisitorId(), variant, event, ...extra });
  try {
    // keepalive so a share that opens another app (WhatsApp, X) still lands.
    void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  } catch {
    /* analytics must never break the quiz */
  }
}
