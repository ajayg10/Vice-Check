/**
 * Experiment Receipts: types.
 *
 * A receipt is the public, checkable record of one Flagsmith experiment: what was promised before launch
 * (the pre-registration), what happened (counts), what the numbers say (stats), whether the data can be
 * trusted (guardrails), and what was decided and by whom (decision + log).
 *
 * Nothing in receipts/ depends on Next.js, React, or this quiz. Copy the folder into any TypeScript app.
 */

export type VariantSpec = {
  /** The value the Flagsmith multivariate flag serves for this version. The first variant is the control. */
  key: string;
  /** Human label, e.g. "Plain share button". */
  label: string;
  /** One or two characters for charts, e.g. "A". */
  short: string;
};

export type MetricSpec = {
  /** Event name, exactly as configured as a metric in Flagsmith (case-sensitive). */
  event: string;
  description: string;
};

export type PreRegistration = {
  question: string;
  hypothesis: string;
  primaryMetric: MetricSpec;
  secondaryMetric?: MetricSpec;
  /** When a visitor counts as "in the test". */
  exposure: string;
  population: string;
  /** The rule in words. The machine version is DecisionPolicy. */
  decisionRule: string;
  /** ISO timestamps with offset. The pre-registration locks at the first event after `start`. */
  window: { start: string; end: string };
};

export type DecisionPolicy = {
  /** The best challenger must beat control with at least this probability (0–1). */
  minProbBeatControl: number;
  /** Every variant needs at least this many exposed visitors before any call is made. */
  minExposedPerVariant: number;
  /** The winner's secondary metric (per exposed visitor) must not be below control's. */
  secondaryMustNotDrop: boolean;
};

export type GuardrailPolicy = {
  /** Sample ratio mismatch: trip when the split check's p-value is below this. */
  srmAlpha: number;
  /** ...and at least this many visitors are exposed in total (small samples are noisy). */
  srmMinExposed: number;
  /**
   * Broken variant: a challenger with at least `minExposed` visitors and zero conversions while control
   * converts at `controlMinRate` or better. That pattern almost always means a bug, not a bad idea.
   */
  brokenVariant?: { minExposed: number; controlMinRate: number };
};

export type ReceiptConfig = {
  id: string;
  title: string;
  /** Multivariate flag that runs the experiment. */
  flag: string;
  /** Boolean flag: when on, everyone gets control. Guardrails turn it on automatically. */
  killSwitchFlag: string;
  /**
   * One boolean "ship" flag per challenger (variant key → flag name). When a ship flag is on, everyone gets
   * that variant. Shipping a winner turns its ship flag on: an on/off change, the most reliable thing the
   * Flagsmith API can do, and undone by turning it off.
   */
  shipFlags: Record<string, string>;
  variants: VariantSpec[];
  /** Planned share of traffic per variant key; must sum to 1. */
  plannedSplit: Record<string, number>;
  preRegistration: PreRegistration;
  decision: DecisionPolicy;
  guardrails: GuardrailPolicy;
};

/** Unique visitors per variant. */
export type VariantCounts = {
  key: string;
  exposed: number;
  converted: number;
  /** Secondary metric count (optional, 0 if unused). */
  secondary: number;
};

export type VariantStats = VariantCounts & {
  rate: number;
  secondaryPerExposed: number;
  /** P(rate > control's rate). Null for control. */
  probBeatsControl: number | null;
  /** P(this variant has the highest rate). */
  probBest: number;
  /** 95% credible interval of the rate. */
  interval: [number, number];
};

export type SrmCheck = { chiSquare: number; df: number; pValue: number };

export type ExperimentStats = {
  variants: VariantStats[];
  totalExposed: number;
  srm: SrmCheck;
};

export type DecisionStatus = "collecting" | "ship" | "keep_control" | "blocked";

export type DecisionCheck = { label: string; pass: boolean; detail: string };

export type Decision = {
  status: DecisionStatus;
  /** The variant key to ship when status is "ship"; the current leader otherwise. */
  candidate: string | null;
  summary: string;
  checks: DecisionCheck[];
};

export type GuardrailResult = {
  id: "srm" | "broken_variant";
  label: string;
  tripped: boolean;
  detail: string;
  variant?: string;
};

export type LogEntry = {
  at: string;
  /** "guardrail" for automatic actions, "human" for approved actions, "system" for notes. */
  actor: "guardrail" | "human" | "system";
  action: string;
  detail: string;
  /** Whether the change reached Flagsmith (false in dry-run or on API error). */
  applied: boolean;
};
