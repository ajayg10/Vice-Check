# Submission text (copy and edit)

**Project name:** Vice Check + Experiment Receipts

**Track:** Test Something Real

**One-liner:** A real three-way A/B test with Flagsmith Experimentation on real visitors, plus a reusable kit that
gives any Flagsmith experiment a public, tamper-evident receipt and automatic safety stops through the Flagsmith API.

**Description:**

Vice Check is a one-minute GTA 6 fan quiz. Quiz apps grow when people share results, so we tested the share button:
a plain "Share your result" button, a "Tag a friend who's 100% you" challenge, and a ready-made story card shared in
one tap. One Flagsmith multivariate flag serves the three versions; `getExperimentFlag` records the exposure when the
result appears; `trackEvent('share_clicked')` records the conversion; identities carry device/source traits.

A/B tests also fail quietly: the plan gets changed after peeking, a bug skews the traffic split, or a version's button
is broken and a good idea "loses". So we built Experiment Receipts, a framework-free kit any Flagsmith team can copy:

- the plan is written before launch and fingerprinted (SHA-256); editing it later shows a warning on the receipt
- live counts, 95% intervals, chance to beat control and to be best, a funnel, and where shares went
- guardrails (sample ratio mismatch, broken variant) that turn the experiment's kill switch on through the Flagsmith
  Management API automatically
- a pre-registered decision rule evaluated check by check; shipping the winner needs a human approval, which turns
  its ship flag on in Flagsmith
- a public decision log of every automatic and human action

**Result:** _fill in: winner, share rate vs control, Flagsmith's win probability, visitors, guardrails status_

**Links:**
- Live app: _URL_
- Live receipt: _URL_/results
- Repo: https://github.com/ajayg10/flagsmith-experiment-receipts
- Demo video: _URL_

**Built with:** Next.js, Flagsmith JS SDK 12.6 (Experimentation events), Flagsmith Management API, Upstash Redis,
Vercel. 29 tests.
