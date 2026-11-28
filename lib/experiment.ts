import type { ReceiptConfig } from "@/receipts/types";

/**
 * Everything about the experiment lives here. The pre-registration below is fingerprinted and locked at
 * the first event after `window.start`; editing it later shows a warning on the public receipt.
 */

export const VARIANTS = ["control", "tag_friend", "ready_card"] as const;
export type Variant = (typeof VARIANTS)[number];

/** Multivariate flag that serves the three share-button versions. */
export const SHARE_CTA_FLAG = "share_cta";
/** Boolean: on = everyone sees control. Guardrails turn it on automatically. */
export const KILL_SWITCH_FLAG = "share_cta_kill_switch";
/** Booleans: on = everyone sees that version. Shipping the winner turns one on. */
export const SHIP_FLAGS: Record<Exclude<Variant, "control">, string> = {
  tag_friend: "share_cta_ship_tag_friend",
  ready_card: "share_cta_ship_ready_card",
};

export const VARIANT_LABELS: Record<Variant, string> = {
  control: "A · Plain \"Share your result\" button",
  tag_friend: "B · \"Tag a friend who's 100% you\" (social challenge)",
  ready_card: "C · Ready-made result card with one-tap share",
};

/** Event names. They must match the metric event names in Flagsmith exactly (case-sensitive). */
export const EVENTS = {
  /** The result screen with the share UI was shown (the exposure). Flagsmith records it via getExperimentFlag. */
  exposed: "result_viewed",
  quizStarted: "quiz_started",
  /** Primary metric. */
  shareClicked: "share_clicked",
  /** Someone opened a link that a visitor in this variant shared. Our own log only. */
  referredVisit: "referred_visit",
} as const;
export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

/** Events that are also sent to Flagsmith with trackEvent (metric names in Flagsmith must match). */
export const FLAGSMITH_EVENTS: EventName[] = [EVENTS.quizStarted, EVENTS.shareClicked];

/** Where a share went. Recorded with share_clicked to explain *why* a version wins. */
export const SHARE_CHANNELS = ["native", "card", "download", "whatsapp", "x", "copy"] as const;
export type ShareChannel = (typeof SHARE_CHANNELS)[number];
export const CHANNEL_LABELS: Record<ShareChannel, string> = {
  native: "Share sheet",
  card: "Card (image)",
  download: "Story download",
  whatsapp: "WhatsApp",
  x: "X",
  copy: "Copy link",
};

export const RECEIPT: ReceiptConfig = {
  id: "vice-check-share-cta",
  title: "Which share button gets more people to share?",
  flag: SHARE_CTA_FLAG,
  killSwitchFlag: KILL_SWITCH_FLAG,
  shipFlags: SHIP_FLAGS,
  variants: [
    { key: "control", label: VARIANT_LABELS.control, short: "A" },
    { key: "tag_friend", label: VARIANT_LABELS.tag_friend, short: "B" },
    { key: "ready_card", label: VARIANT_LABELS.ready_card, short: "C" },
  ],
  plannedSplit: { control: 0.34, tag_friend: 0.33, ready_card: 0.33 },
  preRegistration: {
    question: "Which share button gets more Vice Check quiz-takers to share their result?",
    hypothesis:
      "Turning the share button into a social challenge (B) or handing people a finished, good-looking card (C) will get more quiz-takers to share than a plain \"Share your result\" button (A).",
    primaryMetric: {
      event: EVENTS.shareClicked,
      description: "Unique visitors who press any share action, divided by unique visitors who saw their result.",
    },
    secondaryMetric: {
      event: EVENTS.referredVisit,
      description: "New visitors who open a link shared by someone in that version, per exposed visitor. A click only matters if the link gets opened.",
    },
    exposure: "The result screen (where the share buttons are) is shown. Visitors who quit mid-quiz are not in the test.",
    population: "Every visitor who finishes the quiz, identified by an anonymous ID kept in their browser. Flagsmith splits them 34/33/33.",
    decisionRule:
      "Ship the challenger with the highest probability to beat control if it is at least 90%, every version has at least 30 visitors, its referred visits per visitor are not lower than control's, and no guardrail has tripped. Otherwise keep control.",
    window: { start: "2026-11-29T01:00:00+05:30", end: "2026-11-29T16:00:00+05:30" },
  },
  decision: { minProbBeatControl: 0.9, minExposedPerVariant: 30, secondaryMustNotDrop: true },
  guardrails: {
    srmAlpha: 0.001,
    srmMinExposed: 100,
    brokenVariant: { minExposed: 40, controlMinRate: 0.05 },
  },
};

export function isVariant(value: unknown): value is Variant {
  return typeof value === "string" && (VARIANTS as readonly string[]).includes(value);
}

export function isShareChannel(value: unknown): value is ShareChannel {
  return typeof value === "string" && (SHARE_CHANNELS as readonly string[]).includes(value);
}
