/**
 * DEV ONLY (not shipped): how often each character wins over random answer sets.
 *
 *   npx vite-node scripts/balance.ts            # 1,000,000 random answer sets
 *   npx vite-node scripts/balance.ts 200000     # custom sample size
 */
import { CHARACTERS, CHARACTER_IDS } from "../lib/characters";
import { QUESTIONS, scoreAnswers } from "../lib/questions";

const samples = Number(process.argv[2] ?? 1_000_000);
const C = CHARACTER_IDS.length;
// Same rule as scoreAnswers (highest total, ties by CHARACTER_IDS order), on flat arrays for speed.
const table = QUESTIONS.map((q) => q.answers.map((a) => CHARACTER_IDS.map((id) => a.scores[id] ?? 0)));
const wins = new Array<number>(C).fill(0);
const totals = new Array<number>(C);
const picks = new Array<number>(QUESTIONS.length);

for (let s = 0; s < samples; s++) {
  totals.fill(0);
  for (let q = 0; q < table.length; q++) {
    const pick = (picks[q] = Math.floor(Math.random() * 4));
    const row = table[q][pick];
    for (let c = 0; c < C; c++) totals[c] += row[c];
  }
  let best = 0;
  for (let c = 1; c < C; c++) if (totals[c] > totals[best]) best = c;
  wins[best]++;
  if (s < 1000 && scoreAnswers(picks) !== CHARACTER_IDS[best]) throw new Error("fast scorer disagrees with scoreAnswers");
}

const rows = CHARACTER_IDS.map((id, i) => ({ id, pct: (wins[i] / samples) * 100 })).sort((a, b) => b.pct - a.pct);
console.log(`${samples.toLocaleString("en")} random answer sets, ${C} characters (even = ${(100 / C).toFixed(2)}%)\n`);
for (const { id, pct } of rows) {
  console.log(`${CHARACTERS[id].name.padEnd(22)} ${CHARACTERS[id].game.padEnd(3)} ${pct.toFixed(2).padStart(6)}%  ${"█".repeat(Math.round(pct * 4))}`);
}
const pcts = rows.map((r) => r.pct);
console.log(`\nmin ${Math.min(...pcts).toFixed(2)}%  max ${Math.max(...pcts).toFixed(2)}%`);
