# Launch checklist

Deadline: **29 Nov 2026, 8:00 PM IST**. Late submissions are not accepted.

## 1. Flagsmith (20 min)

- [ ] Create a project, open the environment you'll use, copy the **client-side environment key**.
- [ ] Flag `share_cta`: **on**, value `control`.
  - [ ] Variation: key `tag_friend`, value `tag_friend`.
  - [ ] Variation: key `ready_card`, value `ready_card`.
  - A variation without a key records no exposures.
- [ ] Flag `share_cta_kill_switch`: **off**.
- [ ] Flag `share_cta_ship_tag_friend`: **off**.
- [ ] Flag `share_cta_ship_ready_card`: **off**.
- [ ] Experimentation → metric `share_clicked`: occurrence, higher is better. Optional: `quiz_started`.
- [ ] Experiment on `share_cta`: control 34%, `tag_friend` 33%, `ready_card` 33%, metric `share_clicked`.
      **Don't start it yet.**
- [ ] Organisation settings → API Keys → create one → this is `FLAGSMITH_ADMIN_API_KEY`. Keep it secret.

## 2. Deploy (15 min)

- [ ] Push the repo to GitHub (public).
- [ ] Vercel → import the repo.
- [ ] Vercel → Storage / Marketplace → add **Upstash Redis** (sets the two `UPSTASH_REDIS_REST_*` variables).
- [ ] Env vars: `NEXT_PUBLIC_FLAGSMITH_ENVIRONMENT_ID`, `NEXT_PUBLIC_SITE_URL` (the Vercel URL),
      `FLAGSMITH_ADMIN_API_KEY`, `ADMIN_TOKEN` (long random string), optional `CRON_SECRET`.
- [ ] Set the real launch time in `lib/experiment.ts` → `RECEIPT.preRegistration.window`, then redeploy.
      (Edits after the window opens show "⚠ Edited after launch" on the receipt.)

## 3. Smoke test the live site (10 min)

- [ ] `/?debug=1`, finish the quiz: badge says "variant from flagsmith".
- [ ] `/control`, enter `ADMIN_TOKEN`: all four flags show their live state (no errors).
- [ ] Press "Kill switch ON" on `/control`, then reload `/?debug=1` and finish: badge says "kill_switch".
      Press "Kill switch off". Both actions appear in the decision log on `/results`.
- [ ] Press a share button, open `/results`: counts moved.
- [ ] Paste a shared link in WhatsApp: the preview card shows the character.
- [ ] Back on `/control`, press **"Reset test data (before launch only)"** so smoke-test clicks don't count.
      (The button disappears once the window opens and the plan locks.)

## 4. Start and get traffic

- [ ] Start the experiment in Flagsmith.
- [ ] Post the link: Shorts description + pinned comment, community post, college/class groups, friends.
      Add `?utm_source=youtube` / `?utm_source=whatsapp` so the `source` trait shows where people came from.
- [ ] Check `/results` twice a day. If a guardrail trips, read the log, fix the cause, then "Kill switch off" and
      "Re-arm guardrails" on `/control`.
- [ ] Optional: a free cron (cron-job.org) calling `/api/guardrails?secret=CRON_SECRET` every 10 minutes.

## 5. Finish (29 Nov, before noon)

- [ ] Compare Flagsmith's win probability with the receipt's decision.
- [ ] If the receipt says "Ready to ship": approve it on `/control`. Otherwise keep control (and say so honestly).
- [ ] Fill in `docs/EXPERIMENT_REPORT.md` with the final numbers and screenshots.
- [ ] Record the demo (`docs/DEMO_SCRIPT.md`, ≤ 2:30), upload it.
- [ ] Submit: repo URL, demo video, live URL, track **Test Something Real**. Text in `docs/SUBMISSION.md`.
