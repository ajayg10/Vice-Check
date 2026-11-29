import { CHARACTER_IDS, type CharacterId } from "./characters";

export type Answer = { text: string; scores: Partial<Record<CharacterId, number>> };
export type Question = { prompt: string; answers: Answer[] };

/**
 * 12 questions × 4 answers. Each answer scores 2–4 characters.
 * Balance is checked with `npm run balance` (scripts/balance.ts): keep every character's win rate near 1/20.
 */
export const QUESTIONS: Question[] = [
  {
    prompt: "The plan just went sideways. What do you do?",
    answers: [
      { text: "Stay calm and improvise", scores: { jason: 2, niko: 1, jacob: 2 } },
      { text: "Already had a backup plan", scores: { lucia: 2, lester: 2, michael: 1 } },
      { text: "Floor it", scores: { getaway: 3, franklin: 1 } },
      { text: "Make it worse. On purpose.", scores: { trevor: 2, catalina: 2, gator: 1 } },
    ],
  },
  {
    prompt: "Pick your ride for the night.",
    answers: [
      { text: "Something fast and forgettable", scores: { getaway: 2, franklin: 2, jacob: 1 } },
      { text: "A pink convertible, top down", scores: { influencer: 2, lance: 2, tommy: 1 } },
      { text: "An airboat", scores: { gator: 3, trevor: 1 } },
      { text: "Whatever I can flip tomorrow", scores: { hustler: 2, roman: 2, bigsmoke: 1 } },
    ],
  },
  {
    prompt: "Your crew needs someone to...",
    answers: [
      { text: "Hold it together", scores: { jason: 2, sweet: 2, cj: 1 } },
      { text: "Call the shots", scores: { lucia: 2, tommy: 2 } },
      { text: "Find the money", scores: { hustler: 2, bigsmoke: 1, rosenberg: 2 } },
      { text: "Plan every second of it", scores: { lester: 3, michael: 1 } },
    ],
  },
  {
    prompt: "Perfect evening in the city?",
    answers: [
      { text: "Rooftop sunset, golden hour", scores: { influencer: 2, tommy: 1, michael: 1 } },
      { text: "Quiet bar, nobody knows me", scores: { jason: 1, niko: 2, jacob: 2 } },
      { text: "Cookout on the block with the family", scores: { cj: 2, sweet: 2, bigsmoke: 1 } },
      { text: "Swamp party, no questions", scores: { gator: 2, catalina: 2 } },
    ],
  },
  {
    prompt: "What's in your bag?",
    answers: [
      { text: "Three phones", scores: { hustler: 2, rosenberg: 2, lester: 1 } },
      { text: "Something I shouldn't have", scores: { lucia: 1, jason: 1, catalina: 2 } },
      { text: "Car keys. Lots of them", scores: { getaway: 2, franklin: 2 } },
      { text: "A double order of fries", scores: { bigsmoke: 3, cj: 1 } },
    ],
  },
  {
    prompt: "Someone double-crosses you. You...",
    answers: [
      { text: "Never forget", scores: { lucia: 2, niko: 2, sweet: 1 } },
      { text: "Let it go, mostly", scores: { jason: 2, roman: 2, jacob: 2 } },
      { text: "Post about it", scores: { influencer: 2, lance: 2 } },
      { text: "Send the gator", scores: { gator: 2, trevor: 2 } },
    ],
  },
  {
    prompt: "Pick a soundtrack.",
    answers: [
      { text: "80s synth on the radio", scores: { tommy: 2, lance: 1, getaway: 1 } },
      { text: "90s West Coast hip-hop", scores: { cj: 2, sweet: 2, franklin: 1 } },
      { text: "A podcast about getting rich", scores: { hustler: 2, roman: 1, rosenberg: 2 } },
      { text: "Loud, fast, unapologetic", scores: { trevor: 2, catalina: 2, lucia: 1 } },
    ],
  },
  {
    prompt: "Your life motto?",
    answers: [
      { text: "Ride or die", scores: { sweet: 3, cj: 1, jason: 1 } },
      { text: "Money talks", scores: { tommy: 2, bigsmoke: 2, lance: 1 } },
      { text: "Don't look back", scores: { getaway: 1, niko: 2, franklin: 1 } },
      { text: "Florida, baby", scores: { gator: 2, influencer: 2 } },
    ],
  },
  {
    prompt: "Your old neighbourhood calls for help. You...",
    answers: [
      { text: "Already on my way. It's home.", scores: { cj: 3, sweet: 1 } },
      { text: "Send money, keep my distance", scores: { franklin: 2, michael: 3 } },
      { text: "Ask what's in it for me", scores: { bigsmoke: 2, lance: 2, rosenberg: 1 } },
      { text: "Which one? I've moved a lot.", scores: { niko: 2, roman: 2, lucia: 1 } },
    ],
  },
  {
    prompt: "You land in a new city with one bag. First move?",
    answers: [
      { text: "Call my cousin. He says it's paradise.", scores: { roman: 3, niko: 1 } },
      { text: "Find work and keep my head down", scores: { jacob: 2, jason: 1, cj: 1 } },
      { text: "Rent a suit and act like I belong", scores: { tommy: 2, lance: 2, rosenberg: 1 } },
      { text: "Find the nearest party", scores: { influencer: 2, catalina: 2 } },
    ],
  },
  {
    prompt: "You retire rich at 45. Six months later you're...",
    answers: [
      { text: "Bored stiff and plotting one last job", scores: { michael: 3, lester: 1 } },
      { text: "Running five businesses from a sun lounger", scores: { hustler: 2, franklin: 1, tommy: 1 } },
      { text: "On a beach, finally at peace", scores: { jacob: 2, jason: 1, roman: 1 } },
      { text: "Retire? I'd rather set something on fire", scores: { trevor: 3, catalina: 1 } },
    ],
  },
  {
    prompt: "It's 3 AM and the job is tomorrow. You're...",
    answers: [
      { text: "Triple-checking the plan on six monitors", scores: { lester: 3, lucia: 1 } },
      { text: "Calling my lawyer, just in case", scores: { rosenberg: 3, michael: 1 } },
      { text: "Out for a long, quiet night drive", scores: { jacob: 1, franklin: 2, niko: 1 } },
      { text: "Wide awake and making it everyone's problem", scores: { trevor: 2, lance: 2 } },
    ],
  },
];

/** Deterministic scoring: highest total wins; ties break by character order. */
export function scoreAnswers(answerIndexes: number[]): CharacterId {
  const totals = Object.fromEntries(CHARACTER_IDS.map((id) => [id, 0])) as Record<CharacterId, number>;
  answerIndexes.forEach((answerIndex, questionIndex) => {
    const answer = QUESTIONS[questionIndex]?.answers[answerIndex];
    if (!answer) return;
    for (const [id, points] of Object.entries(answer.scores)) {
      totals[id as CharacterId] += points ?? 0;
    }
  });
  return CHARACTER_IDS.reduce((best, id) => (totals[id] > totals[best] ? id : best), CHARACTER_IDS[0]);
}
