"use client";

import flagsmith from "@flagsmith/flagsmith";
import {
  FLAGSMITH_EVENTS,
  KILL_SWITCH_FLAG,
  SHARE_CTA_FLAG,
  SHIP_FLAGS,
  isVariant,
  type EventName,
  type Variant,
} from "./experiment";
import { getVisitorId } from "./visitor";

const ENVIRONMENT_ID = process.env.NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID ?? "";

export type Assignment = {
  variant: Variant;
  /**
   * Where the variant came from. Only "flagsmith" (a real experiment assignment) is counted as data;
   * kill switch, shipped winner and fallback visitors are not part of the test.
   */
  source: "flagsmith" | "kill_switch" | "shipped" | "fallback";
};

let ready: Promise<boolean> | null = null;

/**
 * Traits stored on the Flagsmith identity, so results can be cut by segment in Flagsmith
 * (e.g. "mobile only" or "came from a friend's link"). No personal data.
 */
function visitorTraits(): Record<string, string | boolean> {
  const params = new URLSearchParams(window.location.search);
  const mobile = window.matchMedia?.("(pointer: coarse)").matches || /Mobi|Android|iPhone/i.test(navigator.userAgent);
  return {
    device: mobile ? "mobile" : "desktop",
    referred: params.has("from"),
    source: (params.get("utm_source") ?? (params.has("from") ? "friend" : "direct")).slice(0, 40),
  };
}

/** Initialise once, identify the anonymous visitor, and turn on the experiment events pipeline. */
export function initFlagsmith(): Promise<boolean> {
  if (!ENVIRONMENT_ID) return Promise.resolve(false);
  if (!ready) {
    ready = (async () => {
      try {
        await flagsmith.init({ environmentID: ENVIRONMENT_ID, enableEvents: true });
        // Exposures without an identity are skipped, so every visitor gets a stable anonymous one.
        await flagsmith.identify(getVisitorId(), visitorTraits());
        return true;
      } catch (error) {
        console.warn("[vice-check] Flagsmith init failed, showing control", error);
        return false;
      }
    })();
  }
  return ready;
}

/**
 * Read the share button variant. getExperimentFlag also records the exposure in Flagsmith,
 * so call it only when the result screen (where the share UI lives) is actually on screen.
 */
export async function getShareVariant(): Promise<Assignment> {
  if (!(await initFlagsmith())) return { variant: "control", source: "fallback" };

  // 1. Kill switch: one toggle in Flagsmith (or a tripped guardrail) puts everyone back on control.
  if (flagsmith.hasFeature(KILL_SWITCH_FLAG)) return { variant: "control", source: "kill_switch" };

  // 2. Shipped winner: an approved ship flag serves that version to everyone, experiment over.
  for (const [variant, shipFlag] of Object.entries(SHIP_FLAGS)) {
    if (flagsmith.hasFeature(shipFlag) && isVariant(variant)) return { variant, source: "shipped" };
  }

  // 3. The experiment: Flagsmith assigns a version and records the exposure.
  const flag = flagsmith.getExperimentFlag(SHARE_CTA_FLAG);
  const value = flag?.value;
  return isVariant(value) ? { variant: value, source: "flagsmith" } : { variant: "control", source: "fallback" };
}

/** Send a metric event to Flagsmith. The name must match the metric's event name exactly. */
export async function trackFlagsmithEvent(name: EventName): Promise<void> {
  if (!FLAGSMITH_EVENTS.includes(name)) return;
  if (!(await initFlagsmith())) return;
  flagsmith.trackEvent(name);
}

/** Events are batched every ~10s; flush when the tab is hidden so a quick share isn't lost. */
export function flushFlagsmithEvents(): void {
  if (!ready) return;
  void flagsmith.flushEvents().catch(() => undefined);
}
