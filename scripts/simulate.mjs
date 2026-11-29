#!/usr/bin/env node
/**
 * LOCAL ONLY: fills the local audit log with simulated visitors so you can see /results work
 * and check that the stats pick the version with the highest true share rate.
 *
 * It never talks to Flagsmith and refuses to post anywhere but localhost, so it can't pollute
 * the real experiment. Local events live in .data/events.json (delete it to reset).
 *
 *   npm run dev                       # in another terminal
 *   npm run simulate                  # 600 visitors, true rates A 12% / B 18% / C 15%
 *   npm run simulate -- --visitors 300 --rates 0.1,0.1,0.1 --days 4
 */

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, all) => {
    if (arg.startsWith("--")) acc.push([arg.slice(2), all[i + 1]]);
    return acc;
  }, []),
);

const base = args.url ?? "http://localhost:3000";
const host = new URL(base).hostname;
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host)) {
  console.error(`Refusing to simulate against ${host}: local only.`);
  process.exit(1);
}

const visitors = Number(args.visitors ?? 600);
const [rA, rB, rC] = (args.rates ?? "0.12,0.18,0.15").split(",").map(Number);
const rates = { control: rA, tag_friend: rB, ready_card: rC };
const split = [["control", 0.34], ["tag_friend", 0.33], ["ready_card", 0.33]];
const characters = [
  "jason", "lucia", "getaway", "influencer", "hustler", "gator",
  "cj", "bigsmoke", "sweet", "catalina", "tommy", "lance", "rosenberg",
  "niko", "roman", "jacob", "michael", "franklin", "trevor", "lester",
];
const channels = { control: ["native", "whatsapp", "x", "copy"], tag_friend: ["native", "whatsapp", "x", "copy"], ready_card: ["card", "download", "whatsapp", "copy"] };
const completion = 0.8;
const referralPerShare = 0.6;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
function assign() {
  let r = Math.random();
  for (const [v, p] of split) if ((r -= p) < 0) return v;
  return "control";
}

async function post(body) {
  const res = await fetch(`${base}/api/events`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
}

const tally = { control: [0, 0], tag_friend: [0, 0], ready_card: [0, 0] };
let n = 0;
for (let i = 0; i < visitors; i++) {
  const id = `v_sim${i.toString().padStart(6, "0")}${Math.random().toString(36).slice(2, 8)}`;
  await post({ visitorId: id, event: "quiz_started" });
  if (Math.random() > completion) continue;
  const variant = assign();
  tally[variant][0]++;
  await post({ visitorId: id, variant, event: "result_viewed", character: pick(characters) });
  if (Math.random() < rates[variant]) {
    tally[variant][1]++;
    await post({ visitorId: id, variant, event: "share_clicked", channel: pick(channels[variant]) });
    if (Math.random() < referralPerShare) {
      await post({ visitorId: `v_ref${i.toString().padStart(6, "0")}${Math.random().toString(36).slice(2, 8)}`, variant, event: "referred_visit" });
    }
  }
  if (++n % 100 === 0) process.stdout.write(`  ${n} visitors finished\n`);
}

const receipt = await (await fetch(`${base}/api/stats`)).json();
console.log("\nTrue rates:", rates);
console.log("Simulated:", Object.fromEntries(Object.entries(tally).map(([v, [e, s]]) => [v, `${s}/${e}`])));
console.table(
  receipt.stats.variants.map((v) => ({
    variant: v.key,
    saw: v.exposed,
    shared: v.converted,
    rate: `${(v.rate * 100).toFixed(1)}%`,
    beatsA: v.probBeatsControl === null ? "-" : `${(v.probBeatsControl * 100).toFixed(1)}%`,
    best: `${(v.probBest * 100).toFixed(1)}%`,
  })),
);
const trueBest = Object.entries(rates).sort((a, b) => b[1] - a[1])[0][0];
const statsBest = receipt.stats.variants.reduce((a, b) => (b.probBest > a.probBest ? b : a)).key;
for (const g of receipt.guardrails) console.log(`Guardrail ${g.id}: ${g.tripped ? "TRIPPED" : "ok"} · ${g.detail}`);
console.log(`Decision: ${receipt.decision.status} · ${receipt.decision.summary}`);
console.log(`True best: ${trueBest} · Stats leader: ${statsBest} ${trueBest === statsBest ? "✓" : "(more visitors needed, or the rates are too close)"}`);
