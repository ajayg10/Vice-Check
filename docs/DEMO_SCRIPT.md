# Demo video script (target 2:30)

1. **0:00–0:15 The problem.** "Quiz apps grow through shares, so which share button works best? And when an A/B test
   says 'B won', how do you know the test itself wasn't broken? We built both: a real experiment on real people, and a
   receipt that proves it."
2. **0:15–0:40 The app.** Take the quiz on a phone, land on the result. Show the three versions with `?preview=`
   (preview mode records nothing).
3. **0:40–1:05 Flagsmith.** Dashboard: `share_cta` with three keyed variations, the `share_clicked` metric, the running
   experiment, the kill switch and ship flags. Then `lib/flagsmith.ts`: identify + traits, `getExperimentFlag` at the
   result screen, `trackEvent`, the kill switch → ship → experiment order.
4. **1:05–1:40 The receipt.** `/results`: decision card with its checks, the plan with the "✓ Unchanged since launch"
   fingerprint, per-version numbers, guardrails, the daily chart, where shares went, the decision log.
5. **1:40–2:05 Guardrails live.** Locally, `npm run simulate` with a broken version (`--rates 0.15,0,0.15`), run the
   guardrails on `/control`: the log shows "🤖 guardrail · kill_switch_on", and the Flagsmith dashboard shows the
   switch turned on by the API. Turn it back off.
6. **2:05–2:30 Ship.** Flagsmith's win probability next to the receipt's decision. Approve the winner on `/control`;
   the ship flag turns on in Flagsmith; the quiz now shows the winner to everyone. "One flag ran the test, the receipt
   proved it, and a human shipped it."
