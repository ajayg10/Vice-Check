import { CHARACTER_IDS, type CharacterId } from "./characters";

export type Answer = { text: string; scores: Partial<Record<CharacterId, number>> };
export type Question = { prompt: string; answers: Answer[] };

export const QUESTIONS: Question[] = [
  {
    prompt: "The plan just went sideways. What do you do?",
    answers: [
      { text: "Stay calm and improvise", scores: { jason: 2, getaway: 1 } },
      { text: "Already had a backup plan", scores: { lucia: 2, hustler: 1 } },
      { text: "Floor it", scores: { getaway: 2, gator: 1 } },
      { text: "Start recording", scores: { influencer: 2 } },
    ],
  },
  {
    prompt: "Pick your ride for the night.",
    answers: [
      { text: "Something fast and forgettable", scores: { getaway: 2 } },
      { text: "A pink convertible", scores: { influencer: 2, lucia: 1 } },
      { text: "An airboat", scores: { gator: 2 } },
      { text: "Whatever I can flip tomorrow", scores: { hustler: 2 } },
    ],
  },
  {
    prompt: "Your crew needs someone to...",
    answers: [
      { text: "Hold it together", scores: { jason: 2 } },
      { text: "Call the shots", scores: { lucia: 2 } },
      { text: "Find the money", scores: { hustler: 2 } },
      { text: "Cause a distraction", scores: { gator: 1, influencer: 1 } },
    ],
  },
  {
    prompt: "Perfect evening in the city?",
    answers: [
      { text: "Rooftop sunset, golden hour", scores: { influencer: 2 } },
      { text: "Quiet bar, nobody knows me", scores: { jason: 2 } },
      { text: "Night drive on the causeway", scores: { getaway: 2, lucia: 1 } },
      { text: "Swamp party, no questions", scores: { gator: 2 } },
    ],
  },
  {
    prompt: "What's in your bag?",
    answers: [
      { text: "Three phones", scores: { hustler: 2, influencer: 1 } },
      { text: "Something I shouldn't have", scores: { lucia: 1, jason: 1 } },
      { text: "Car keys. Lots of them", scores: { getaway: 2 } },
      { text: "Beef jerky and a flashlight", scores: { gator: 2 } },
    ],
  },
  {
    prompt: "Someone double-crosses you. You...",
    answers: [
      { text: "Never forget", scores: { lucia: 2 } },
      { text: "Let it go, mostly", scores: { jason: 2 } },
      { text: "Post about it", scores: { influencer: 2 } },
      { text: "Send the gator", scores: { gator: 2 } },
    ],
  },
  {
    prompt: "Pick a soundtrack.",
    answers: [
      { text: "80s synth on the radio", scores: { getaway: 1, jason: 1 } },
      { text: "Whatever's trending", scores: { influencer: 2 } },
      { text: "Podcast about getting rich", scores: { hustler: 2 } },
      { text: "Loud, fast, unapologetic", scores: { lucia: 1, gator: 1 } },
    ],
  },
  {
    prompt: "Your life motto?",
    answers: [
      { text: "Ride or die", scores: { jason: 1, lucia: 1 } },
      { text: "Money talks", scores: { hustler: 2 } },
      { text: "Don't look back", scores: { getaway: 2 } },
      { text: "Florida, baby", scores: { gator: 2 } },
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
