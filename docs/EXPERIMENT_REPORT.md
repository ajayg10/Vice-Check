# Experiment report: the share button

> Fill this in on 29 Nov with the final numbers. Everything above "Results" was written before launch and must not
> change (it is the same text as `RECEIPT.preRegistration` in `lib/experiment.ts`, and its fingerprint is shown
> on `/results`).

## Question

Which share button gets more Vice Check quiz-takers to share their result?

## Hypothesis

Turning the share button into a social challenge (B) or handing people a finished, good-looking card (C) will get more
quiz-takers to share than a plain "Share your result" button (A).

## Setup

| | |
|---|---|
| Flag | `share_cta` (multivariate): `control`, `tag_friend`, `ready_card` |
| Split | 34 / 33 / 33, by Flagsmith, per anonymous identity |
| Exposure | Result screen shown (`getExperimentFlag`) |
| Primary metric | `share_clicked` (occurrence, higher is better) |
| Secondary metric | Referred visits per exposed visitor (our audit log) |
| Decision rule | Ship the challenger with the highest probability to beat control if ≥ 90%, every version has ≥ 30 visitors, its referred visits are not lower than control's, and no guardrail tripped; otherwise keep A |
| Safety | `share_cta_kill_switch`, turned on automatically by the guardrails (sample ratio mismatch, broken variant) |
| Shipping | Owner approval on `/control` turns on `share_cta_ship_<variant>` |
| Plan fingerprint | _first 16 characters from /results_ · locked at _time_ · _unchanged / edited_ |
| Window | _start_ → _end_ |

## Results

| Version | Saw result | Shared | Share rate | Flagsmith: chance to beat A | Referred visits |
|---|---|---|---|---|---|
| A · plain | | | | baseline | |
| B · tag a friend | | | | | |
| C · ready card | | | | | |

- Sample ratio check: χ² = __, p = __ (healthy / mismatch)
- Guardrail actions during the test: _none / what tripped, when, and what was fixed (copy from the decision log)_
- Where shares went: _the channel that explains the difference_
- Segments (Flagsmith traits): _mobile vs desktop, friend vs direct, if there is enough data_

_Screenshot: Flagsmith experiment results_

_Screenshot: /results page_

## Decision

_Approved X on /control on __ (ship flag on) because ___. / Kept control because the rule's checks didn't all pass: ___._

## What we learned

- 
- 

## Limits

- Four days of traffic, mostly from one creator's audience, so the result may not hold for other audiences.
- Anonymous IDs live in the browser: one person on two devices counts twice.
- A share click is not a guaranteed share (the user may close the share sheet), which is why referred visits are
  tracked as the second check.
