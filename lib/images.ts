import type { CharacterId, Game } from "./characters";

/** Which files exist in public/images (filled in by next.config.ts at build / dev start). */
const FILES = new Set<string>(JSON.parse(process.env.NEXT_PUBLIC_IMAGES ?? "[]") as string[]);
const EXTS = ["webp", "jpg", "jpeg", "png", "avif"];

/** Image slots. Every slot has a CSS fallback, so a missing file is never a broken page. */
export const SLOTS = {
  title: "bg/title",
  quiz: "bg/quiz",
  passed: "bg/passed",
  loading: (game: Game) => `loading/${game.toLowerCase()}`,
  character: (id: CharacterId) => `characters/${id}`,
};

/** Public URL for a slot (any supported extension), or null while the file doesn't exist yet. */
export function imageFor(slot: string, exts = EXTS): string | null {
  for (const ext of exts) if (FILES.has(`${slot}.${ext}`)) return `/images/${slot}.${ext}`;
  return null;
}
