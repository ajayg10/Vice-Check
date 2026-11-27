import { describe, expect, it } from "vitest";
import { CHARACTER_IDS } from "@/lib/characters";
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
    const picks = [0, 1, 2, 3, 0, 1, 2, 3];
    expect(scoreAnswers(picks)).toBe(scoreAnswers(picks));
  });

  it("every character can be the result", () => {
    // Search answer combinations until each character has won at least once.
    const seen = new Set<string>();
    for (let seed = 0; seed < 4 ** 8 && seen.size < CHARACTER_IDS.length; seed++) {
      const picks = QUESTIONS.map((_, i) => Math.floor(seed / 4 ** i) % 4);
      seen.add(scoreAnswers(picks));
    }
    expect([...seen].sort()).toEqual([...CHARACTER_IDS].sort());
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
