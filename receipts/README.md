# Experiment Receipts

**A public, checkable receipt for every Flagsmith experiment.**

Flagsmith tells you which version won. A receipt shows *why anyone should believe it*:

| Part of the receipt | The question it answers |
|---|---|
| **Pre-registration + fingerprint** | Was the plan written before the data came in, and has anyone edited it since? |
| **Counts and stats** | What actually happened, with uncertainty (95% intervals, chance to beat control, chance to be best)? |
| **Guardrails** | Can the data be trusted, or is something broken (unfair traffic split, a version that can't convert)? |
| **Decision** | What does the pre-registered rule say, check by check? |
| **Decision log** | Who changed what, when, and why: automatic safety actions and human approvals. |

It also closes the loop with Flagsmith: a tripped guardrail turns the experiment's **kill switch** on through the
Flagsmith API, and a person **approves** the winner, which turns its **ship flag** on. Nothing ships by itself.

## Why

Most A/B tests quietly go wrong in the same few ways:

- **Moving the goalposts.** Changing the metric or the threshold after peeking at the data. → The fingerprint locks the
  plan at launch and the receipt shows a warning if it changes.
- **Broken assignment.** A bug sends 60% of users to one version (sample ratio mismatch), so the comparison is unfair.
  → SRM guardrail, which also stops the test automatically.
- **Broken variant.** A version's button doesn't work, it "loses", and a good idea gets thrown away. → Broken-variant
  guardrail.
- **Peeking and shipping early.** → A minimum sample per version and a probability threshold before any "ship".
- **"Trust me" results.** → Everything is public: raw counts, CSV, JSON, and a log of every decision.

## What's in the folder

Plain TypeScript, no framework, no dependencies (uses `fetch` and Web Crypto). Copy `receipts/` into any app.

| File | What it does |
|---|---|
| `types.ts` | `ReceiptConfig` (your experiment), counts, stats, decision and log types |
| `stats.ts` | `computeStats()`: Beta-binomial win probabilities, intervals, `srmCheck()` (chi-square, any number of variants) |
| `guardrails.ts` | `evaluateGuardrails()`: sample ratio mismatch and broken-variant checks |
| `decision.ts` | `decide()`: applies the pre-registered rule and explains each check |
| `hash.ts` | `fingerprint()`: SHA-256 of the plan and rules, key-order independent |
| `flagsmith-admin.ts` | `FlagsmithAdmin`: read and toggle a flag through the Flagsmith Management API (classic and versioned environments) |

## Use it in your app

```ts
import { computeStats, evaluateGuardrails, decide, fingerprint, FlagsmithAdmin, type ReceiptConfig } from "./receipts";

const config: ReceiptConfig = {
  id: "checkout-button",
  title: "Does a green checkout button get more purchases?",
  flag: "checkout_button",                       // multivariate flag running the experiment
  killSwitchFlag: "checkout_button_kill_switch", // boolean: on = everyone gets control
  shipFlags: { green: "checkout_button_ship_green" }, // boolean per challenger: on = everyone gets it
  variants: [
    { key: "control", label: "Grey button", short: "A" },
    { key: "green", label: "Green button", short: "B" },
  ],
  plannedSplit: { control: 0.5, green: 0.5 },
  preRegistration: {
    question: "...", hypothesis: "...",
    primaryMetric: { event: "purchase", description: "..." },
    exposure: "...", population: "...", decisionRule: "...",
    window: { start: "2026-12-01T00:00:00Z", end: "2026-12-08T00:00:00Z" },
  },
  decision: { minProbBeatControl: 0.95, minExposedPerVariant: 200, secondaryMustNotDrop: false },
  guardrails: { srmAlpha: 0.001, srmMinExposed: 200, brokenVariant: { minExposed: 100, controlMinRate: 0.02 } },
};

// 1. Counts: unique exposed / converted visitors per variant, from wherever you log events.
const stats = computeStats(
  [
    { key: "control", exposed: 1040, converted: 52, secondary: 0 },
    { key: "green", exposed: 1012, converted: 71, secondary: 0 },
  ],
  config.plannedSplit,
);

// 2. Trust checks and the decision.
const guardrails = evaluateGuardrails(stats, config);
const decision = decide(stats, guardrails, config); // { status: "ship" | "collecting" | "keep_control" | "blocked", ... }

// 3. Safety: stop the test if the data can't be trusted.
const admin = new FlagsmithAdmin(process.env.FLAGSMITH_ADMIN_API_KEY!, process.env.FLAGSMITH_ENVIRONMENT_KEY!);
if (guardrails.some((g) => g.tripped)) await admin.setEnabled(config.killSwitchFlag, true);

// 4. Lock the plan at launch: store this once, compare later.
const fp = await fingerprint({ preRegistration: config.preRegistration, decision: config.decision, guardrails: config.guardrails });
```

Your app's flag logic needs one small rule so the kill switch and ship flags take effect:

```ts
if (flagsmith.hasFeature(config.killSwitchFlag)) return "control";
for (const [variant, flag] of Object.entries(config.shipFlags)) if (flagsmith.hasFeature(flag)) return variant;
return flagsmith.getExperimentFlag(config.flag)?.value; // the experiment (records the exposure)
```

Vice Check (the rest of this repo) is a complete example: `lib/receipt.ts` wires the kit to an event store,
`app/results` renders the public receipt, and `app/control` is the approval screen.

## Design choices

- **Only on/off is written to Flagsmith, never a flag's value.** Toggling `enabled` is the documented, stable part of
  the Management API; that's why shipping uses a boolean ship flag per variant instead of rewriting a value.
- **Guardrails are about trust, not about who wins.** A version that is simply worse is the experiment working; a
  version that can't convert at all, or a broken split, is a bug.
- **Automatic for safety, human for shipping.** Stopping a broken test is safe to automate; rolling a change out to
  everyone is a decision, so it needs a person and a public reason.
- **Flagsmith stays the source of truth.** The receipt is an independent, auditable second opinion next to Flagsmith's
  own win probability.

## Tests

`tests/stats.test.ts`, `tests/receipts.test.ts` and `tests/flagsmith-admin.test.ts` cover the stats (including exact
chi-square p-values), every guardrail and decision path, the fingerprint, and the Flagsmith API calls (mocked).
