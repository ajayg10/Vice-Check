import { describe, expect, it } from "vitest";
import { CHARACTER_IDS, type CharacterId } from "@/lib/characters";
import { isShareChannel, isVariant, VARIANTS } from "@/lib/experiment";
import { QUESTIONS, scoreAnswers } from "@/lib/questions";

describe("quiz", () => {
  it("every answer scores only known characters", () => {
    for (const q of QUESTIONS) {
      for (const a of q.answers) {
        for (const id of Object.keys(a.scores)) expect(CHARACTER_IDS).toContain(id);
      }
    }
  });

  it("is deterministic", () => {
    const picks = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3];
    expect(scoreAnswers(picks)).toBe(scoreAnswers(picks));
  });

  it("every character can be the result", () => {
    // One fixed answer path (answer index per question) that must produce each character.
    const paths: Record<CharacterId, number[]> = {
    jason: [0, 2, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1],
    lucia: [1, 0, 1, 0, 1, 0, 3, 1, 3, 0, 3, 0],
    getaway: [2, 0, 0, 1, 2, 1, 0, 2, 0, 0, 3, 1],
    influencer: [2, 1, 3, 0, 3, 2, 3, 3, 0, 3, 1, 2],
    hustler: [1, 3, 2, 2, 0, 2, 2, 2, 1, 3, 1, 2],
    gator: [0, 2, 1, 3, 3, 3, 1, 3, 3, 2, 2, 0],
    cj: [0, 1, 1, 2, 3, 3, 1, 3, 0, 1, 0, 1],
    bigsmoke: [3, 3, 2, 2, 3, 0, 0, 1, 2, 3, 0, 2],
    sweet: [1, 3, 0, 2, 2, 0, 1, 0, 2, 2, 1, 3],
    catalina: [3, 0, 3, 3, 1, 2, 3, 2, 3, 3, 1, 1],
    tommy: [3, 0, 1, 0, 0, 3, 0, 1, 0, 2, 1, 0],
    lance: [1, 1, 2, 2, 1, 2, 0, 2, 2, 2, 3, 3],
    rosenberg: [3, 2, 2, 2, 2, 0, 2, 2, 2, 2, 0, 1],
    niko: [0, 2, 0, 1, 3, 0, 1, 2, 3, 0, 0, 2],
    roman: [3, 3, 1, 0, 3, 1, 2, 0, 3, 0, 2, 3],
    jacob: [3, 0, 2, 1, 0, 1, 3, 1, 0, 1, 2, 2],
    michael: [3, 3, 3, 0, 2, 2, 3, 0, 1, 1, 0, 1],
    franklin: [3, 0, 1, 0, 2, 3, 1, 2, 1, 1, 1, 2],
    trevor: [3, 2, 3, 1, 3, 3, 3, 0, 1, 0, 3, 3],
    lester: [1, 2, 3, 1, 0, 1, 0, 2, 0, 0, 0, 0],
    };
    for (const id of CHARACTER_IDS) expect(scoreAnswers(paths[id]), id).toBe(id);
  });

  it("has 12 questions of 4 answers, each scoring 2-4 characters", () => {
    expect(QUESTIONS).toHaveLength(12);
    for (const q of QUESTIONS) {
      expect(q.answers).toHaveLength(4);
      for (const a of q.answers) expect(Object.keys(a.scores).length).toBeGreaterThanOrEqual(2);
      for (const a of q.answers) expect(Object.keys(a.scores).length).toBeLessThanOrEqual(4);
    }
  });
});

describe("experiment contract", () => {
  it("accepts only the three versions", () => {
    expect(VARIANTS).toEqual(["control", "tag_friend", "ready_card"]);
    expect(isVariant("tag_friend")).toBe(true);
    expect(isVariant("winner")).toBe(false);
    expect(isVariant(undefined)).toBe(false);
  });

  it("accepts only known share channels", () => {
    expect(isShareChannel("whatsapp")).toBe(true);
    expect(isShareChannel("email")).toBe(false);
  });
});
