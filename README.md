# Vice Check + Experiment Receipts

**Run a real A/B test with Flagsmith, and prove the result can be trusted.**

> Toggle Wars (WeMakeDevs × Flagsmith) · Track: **Test Something Real**

This repo has two parts:

1. **Vice Check**: a one-minute, fan-made GTA personality quiz ("Which GTA character are you?"): 12 questions,
   20 characters from San Andreas to GTA 6, styled like a game menu. Real people use it, and it runs a real three-way experiment with Flagsmith on the most important button in the app: **Share**.
2. **Experiment Receipts** (`receipts/`): a small, reusable kit that turns any Flagsmith experiment into a public
   **receipt**: the plan written before launch (and proof it wasn't edited), the raw numbers, the math, automatic
   safety checks that can stop a broken test through the Flagsmith API, and a log of every decision with who made it.

The quiz is the real-world proof. The kit is what other teams can take away.

---

## Contents

- [New here? The ideas in 2 minutes](#new-here-the-ideas-in-2-minutes)
- [What we're testing](#what-were-testing)
- [How it works](#how-it-works)
- [How Flagsmith is used](#how-flagsmith-is-used)
- [Experiment Receipts](#experiment-receipts)
- [Guardrails and the control room](#guardrails-and-the-control-room)
- [Who this is useful for](#who-this-is-useful-for)
- [Run it locally](#run-it-locally)
- [Set up Flagsmith](#set-up-flagsmith)
- [Deploy](#deploy)
- [Pages and API](#pages-and-api)
- [Code map](#code-map)
- [Tests](#tests)

---

## New here? The ideas in 2 minutes

**Feature flag.** A switch in your app that you control from a dashboard instead of from code. `if (flag is on) show
the new thing`. You can turn features on or off for everyone, or for some users, without deploying.

**Flagsmith.** An open-source feature flag service. You create flags in its dashboard; your app asks Flagsmith which
flags are on for each user through its SDK.

**Multivariate flag.** A flag with more than two values, e.g. `control`, `tag_friend`, `ready_card`. Flagsmith gives
each user one of them, in percentages you choose (here 34% / 33% / 33%), and keeps giving the same user the same one.

**A/B test (experiment).** Show different versions to different users at the same time and measure which version
does better on one number (the **metric**). Here: "what share of people who see their result press Share?"

**Flagsmith Experimentation.** Flagsmith's built-in A/B testing. The app tells Flagsmith when a user was **exposed**
(saw a version) and when they **converted** (did the thing), and Flagsmith calculates the **probability each version
is better**.

**Why a "receipt"?** A/B tests go wrong in quiet ways: the plan gets changed after peeking, a bug sends most users to
one version, a version's button is broken so it "loses". The receipt makes all of that visible and checkable.

## What we're testing

Quiz apps grow when people share their results, so the share button matters more than any other. We don't guess which
design works; real visitors decide.

| Version | What the visitor sees after the quiz |
|---|---|
| **A · control** | A plain "Share your result" button |
| **B · tag_friend** | A social challenge: "Tag a friend who's 100% Lucia 👀", with challenge wording in the shared text |
| **C · ready_card** | A finished, story-sized result card, shared as an image in one tap |

**Written before launch** (rendered on `/results` and fingerprinted, see below):

- **Hypothesis:** B (social challenge) or C (ready card) gets more quiz-takers to share than A.
- **Primary metric:** `share_clicked`: unique visitors who press any share action ÷ visitors who saw their result.
- **Secondary metric:** `referred_visit`: friends who actually open a shared link, per visitor. A "share" nobody sees
  isn't a win.
- **Exposure:** the result screen appears. People who quit mid-quiz are not in the test.
- **Decision rule:** ship the best challenger if it beats A with ≥ 90% probability, every version has ≥ 30 visitors,
  its referred visits aren't lower than A's, and no guardrail tripped. Otherwise keep A.

## How it works

```mermaid
flowchart LR
  V[Visitor] -->|takes quiz| Q[Vice Check]
  Q -->|identify + traits| FS[(Flagsmith)]
  Q -->|getExperimentFlag share_cta| FS
  FS -->|A, B or C| Q
  Q -->|trackEvent share_clicked| FS
  Q -->|same events| API["/api/events"]
  API --> DB[(Redis audit log)]
  DB --> R["/results: the receipt"]
  API -->|after each batch| G{Guardrails}
  G -->|tripped| ADM[Flagsmith Admin API]
  ADM -->|kill switch ON| FS
  O[Owner] -->|approve winner on /control| ADM
  ADM -->|ship flag ON| FS
```

1. A visitor opens the quiz. The app creates an anonymous ID in the browser and **identifies** them in Flagsmith,
   with traits `device`, `referred`, `source` (no personal data).
2. They answer 12 questions. When the result screen appears, the app asks Flagsmith for the `share_cta` flag with
   `getExperimentFlag`. Flagsmith picks A, B or C and records the **exposure**.
3. If they press any share action, the app sends `trackEvent('share_clicked')` to Flagsmith (and flushes immediately,
   because sharing often opens another app).
4. The same events go to our own **audit log**, so `/results` can show raw counts that anyone can check.
5. After events arrive, the server re-checks the **guardrails** (at most every 2 minutes). If one trips, it turns on
   the kill switch in Flagsmith through the **Admin API**, and everyone goes back to A. That's written to the public log.
6. When the decision rule says "ship", the owner approves it on `/control`, which turns on that version's **ship flag**
   in Flagsmith. Everyone now gets the winner, no deploy.

## How Flagsmith is used

Flagsmith runs the whole life of the change, not a single toggle:

| Flagsmith feature | Where | What it does here |
|---|---|---|
| Multivariate flag `share_cta` | `lib/flagsmith.ts` | Holds A/B/C and splits traffic 34/33/33 |
| Identities + traits | `lib/flagsmith.ts` | Stable anonymous identity per visitor; `device`, `referred`, `source` traits for segment analysis |
| Experimentation: exposure | `getExperimentFlag('share_cta')` | Called only when the share UI is on screen |
| Experimentation: metric event | `trackEvent('share_clicked')` + `flushEvents()` | The conversion |
| Experimentation results | Flagsmith dashboard | Official win probability |
| Kill switch `share_cta_kill_switch` | client + Admin API | Everyone back to A instantly; flipped automatically by guardrails |
| Ship flags `share_cta_ship_tag_friend`, `share_cta_ship_ready_card` | client + Admin API | Roll the approved winner out to everyone |
| Management (Admin) API | `receipts/flagsmith-admin.ts` | Server reads and toggles flags; supports versioned environments |

Which version a visitor gets is decided in this order: **kill switch → ship flag → experiment**. Only visitors who got
their version from the experiment are counted, so the data stays clean after a stop or a ship.

## Experiment Receipts

`receipts/` is framework-free TypeScript you can copy into any app. Full docs: [`receipts/README.md`](receipts/README.md).

| Part | Question it answers |
|---|---|
| Pre-registration + **fingerprint** (SHA-256) | Was the plan written before the data, and is it unchanged? It locks at the first visitor after launch; any later edit shows "⚠ Edited after launch". |
| **Stats** | Share rate, 95% interval, chance to beat A, chance to be best (Bayesian, seeded so it's reproducible) |
| **Guardrails** | Is the traffic split fair (sample ratio mismatch)? Can every version convert (broken variant)? |
| **Decision** | What does the rule say, check by check, with the numbers? |
| **Decision log** | Every automatic and human action, with time and reason |

## Guardrails and the control room

**Guardrails are automatic** because stopping a broken test is always safe:

- **Sample ratio mismatch:** with 100+ visitors, if the split is far from 34/33/33 (chi-square p < 0.001), assignment is
  broken and the comparison is unfair.
- **Broken variant:** a version with 40+ visitors and zero shares while A converts at 5%+ is almost certainly a bug.

When one trips, the server turns on `share_cta_kill_switch` through the Flagsmith Admin API and logs it. It fires once
per trip and won't fight a person who turns the switch back off.

**Shipping needs a human.** `/control` (password: `ADMIN_TOKEN`) shows what the rule says and the live flag states,
and has buttons to ship a version, un-ship, flip the kill switch, run or re-arm the guardrails, and (before launch
only) reset smoke-test data. Shipping against the rule's recommendation is possible but needs a written reason, which
is published in the log. Once the plan is locked, the data can no longer be reset.

## Who this is useful for

- **Product and growth teams** running experiments: the guardrails catch the bugs that quietly ruin tests, and a
  receipt link replaces "trust me, B won" in a meeting.
- **Developers using Flagsmith:** drop `receipts/` in, describe the experiment once, and get stats, safety stops through
  the Flagsmith API and an approval step without building them.
- **Open-source projects and indie makers** who want to show users honestly why something changed.
- **Students and teams learning experimentation:** a small, readable, tested example of a complete experiment, from
  hypothesis to shipped winner.

## The quiz and the UI

- **20 characters** in `lib/characters.ts`, each with a `game` (`SA`, `VC`, `IV`, `V`, `VI`), tagline, description,
  traits, emoji and a two-colour gradient. The original six GTA 6 IDs are unchanged, so old `/r/[id]` links and analytics
  still work. New IDs are only ever added, never renamed (they're keys in the Redis character hash).
- **12 questions × 4 answers** in `lib/questions.ts`; each answer scores 2–4 characters. Highest total wins, ties go by
  character order. `npm run balance` prints how often each character wins over 1M random answer sets
  (currently 4.1%–6.3% each; an even split is 5%).
- **Screens:** title screen with a character-select roster → short skippable loading screen with a tip → "mission"
  questions (keys 1–4, or arrows + Enter) → MISSION PASSED result card → the share area being tested.
- **Design tokens** (colours, fonts, shadows, skew) are CSS variables at the top of `app/globals.css`. Fonts load with
  `next/font` (Anton, Barlow Condensed, Inter). Motion is CSS only and switches off with `prefers-reduced-motion`.

**Images (optional).** Everything has a CSS fallback. Drop files into `public/images` and they're used automatically
(the file list is read at build / dev-server start, so restart `npm run dev` after adding one). Any of `.jpg`, `.png`,
`.webp` works; the OG card only uses `.png`/`.jpg` portraits.

| Path | Size | Used for |
|---|---|---|
| `public/images/bg/title.jpg` | 1920×1080 | Title screen |
| `public/images/bg/quiz.jpg` | 1920×1080 | Question screens |
| `public/images/bg/passed.jpg` | 1920×1080 | Result + shared-result page |
| `public/images/loading/{sa,vc,iv,v,vi}.jpg` | 1920×1080 | Loading screen, one per game |
| `public/images/characters/<id>.png` | 800×1000 | Roster tile, result card, OG card |

Ready-to-paste generation prompts for every slot: [`docs/IMAGE_PROMPTS.md`](docs/IMAGE_PROMPTS.md).

## Run it locally

Needs Node.js 20+.

```bash
npm install
cp .env.example .env.local        # fill in NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID at least
npm run dev                       # http://localhost:3000
```

- Without a Flagsmith key the quiz works and shows version A, but nothing is counted (no experiment assignment).
- `/?preview=tag_friend` (or `ready_card`, `control`) shows a version **without recording anything**, for demos.
- `/?debug=1` shows which version you got and why (`flagsmith`, `kill_switch`, `shipped`, `fallback`).
- Locally, events go to `.data/events.json`. Delete the folder to reset.

**Try the receipt with simulated traffic (local only):**

```bash
npm run simulate                                   # 600 visitors, true share rates A 12% / B 18% / C 15%
npm run simulate -- --visitors 300 --rates 0.1,0.1,0.1
```

The simulator never talks to Flagsmith and refuses any host but localhost. It prints the true rates next to what the
receipt concludes, the guardrails and the decision.

## Set up Flagsmith

1. Create a project in [Flagsmith](https://app.flagsmith.com) and open the environment you'll use. Copy its
   **client-side environment key** → `NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID`.
2. Create these flags:

   | Flag | Type | Initial state |
   |---|---|---|
   | `share_cta` | multivariate, value `control` | **on**; add variations with **key and value** `tag_friend` and `ready_card` (a variation without a key records no exposures) |
   | `share_cta_kill_switch` | boolean | off |
   | `share_cta_ship_tag_friend` | boolean | off |
   | `share_cta_ship_ready_card` | boolean | off |

3. Experimentation → create metric **`share_clicked`** (occurrence, higher is better). Optional: `quiz_started`.
4. Create the experiment on `share_cta`: control 34%, `tag_friend` 33%, `ready_card` 33%, metric `share_clicked`.
   **Start it after the app is deployed** (starting locks the flag).
5. For the automation: Organisation settings → API Keys → create a key → `FLAGSMITH_ADMIN_API_KEY` (server only).

Flagsmith's "Set up with a coding agent" prompt (docs → Experimentation) can create steps 2–4 with the Flagsmith CLI.

## Deploy

On Vercel: import the repo, add an **Upstash Redis** database from the Vercel marketplace, set the environment
variables, deploy.

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID` | Everything (public) |
| `NEXT_PUBLIC_SITE_URL` | Share links and cards |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The public receipt in production |
| `FLAGSMITH_ADMIN_API_KEY` | Guardrails flipping the kill switch, shipping from `/control` (server only) |
| `ADMIN_TOKEN` | Opening `/control` |
| `CRON_SECRET` | Optional: scheduled guardrail checks via `/api/guardrails` |

Step-by-step launch list: [`docs/LAUNCH_CHECKLIST.md`](docs/LAUNCH_CHECKLIST.md).

## Pages and API

| Path | What it is |
|---|---|
| `/` | The quiz |
| `/r/[character]` | Shared result page (link preview with the result card) |
| `/results` | **The public experiment receipt** |
| `/control` | Owner's control room (needs `ADMIN_TOKEN`) |
| `POST /api/events` | Records an event (validated, deduplicated per visitor, rate-limited) |
| `GET /api/stats` | The full receipt as JSON |
| `GET /api/export` | Aggregate counts as CSV (no visitor IDs) |
| `GET/POST /api/control` | Live flag states / actions (needs `x-admin-token`) |
| `GET /api/guardrails` | Run the guardrails (needs `CRON_SECRET`) |
| `GET /api/og?c=…[&format=story]` | Result card image, 1200×630 or 1080×1920 |

## Code map

| Path | What it does |
|---|---|
| `receipts/` | **The reusable kit**: stats, guardrails, decision, fingerprint, Flagsmith Admin API client |
| `lib/characters.ts`, `lib/questions.ts` | The 20 characters and 12 questions; `scoreAnswers()` |
| `lib/images.ts` | Optional art in `public/images`, with CSS fallbacks |
| `lib/experiment.ts` | This experiment: flags, versions, events, the pre-registration (`RECEIPT`) |
| `lib/flagsmith.ts` | SDK init, identify + traits, kill switch → ship → experiment, `trackEvent` |
| `lib/receipt.ts` | Builds the receipt from the event store; runs guardrails |
| `lib/store.ts` | Audit log on Redis (or a local JSON file): unique visitors, daily and channel breakdowns, rate limit, decision log |
| `components/Quiz.tsx`, `ShareCta.tsx` | The quiz and the three share versions |
| `components/ResultsDashboard.tsx`, `ReceiptParts.tsx`, `DailyChart.tsx` | The receipt page |
| `components/ControlPanel.tsx` | The control room |
| `scripts/simulate.mjs` | Local-only traffic simulator |
| `scripts/balance.ts` | Dev-only: win rate per character over random answer sets |
| `docs/` | Launch checklist, demo script, experiment report, submission text |

## Tests

```bash
npm test           # 30 tests: quiz scoring, stats and exact chi-square p-values, guardrails, decision rule,
                   # fingerprint, Flagsmith Admin API calls (mocked, classic and versioned environments)
npm run typecheck
```

## Limits (honest ones)

- Four days of traffic, mostly from one creator's audience; the result may not hold for other audiences.
- The anonymous ID lives in the browser, so one person on two devices counts twice.
- A share click is not a guaranteed share (people can close the share sheet), which is why referred visits are the
  second check.

---

Fan-made. Not affiliated with Rockstar Games or Take-Two Interactive. MIT licensed.
