"use client";

import type { Character } from "@/lib/characters";
import { VARIANT_LABELS } from "@/lib/experiment";
import type { Assignment } from "@/lib/flagsmith";
import ShareCta from "./ShareCta";

export function ResultHero({ character, kicker }: { character: Character; kicker: string }) {
  return (
    <div
      className="result-hero"
      style={{ background: `linear-gradient(135deg, ${character.colors[0]}, ${character.colors[1]})` }}
    >
      <p className="kicker">{kicker}</p>
      <h2>
        {character.emoji} {character.name}
      </h2>
      <p className="tagline">{character.tagline}</p>
      <p>{character.description}</p>
      <div className="chips">
        {character.traits.map((t) => (
          <span key={t} className="chip">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ResultView({
  character,
  assignment,
  debug,
  preview,
  onRetake,
}: {
  character: Character;
  assignment: Assignment | null;
  debug: boolean;
  preview: boolean;
  onRetake: () => void;
}) {
  return (
    <section>
      {debug && assignment && (
        <span className="badge">
          {preview ? "preview (not tracked)" : `variant from ${assignment.source}`}: {VARIANT_LABELS[assignment.variant]}
        </span>
      )}
      <ResultHero character={character} kicker="You are" />

      {assignment ? (
        <ShareCta character={character} variant={assignment.variant} tracked={!preview && assignment.source === "flagsmith"} />
      ) : (
        <div className="card share" aria-busy>
          <p className="sub">Getting your share card ready…</p>
        </div>
      )}

      <div className="row">
        <button className="btn secondary" onClick={onRetake}>
          Retake quiz
        </button>
      </div>
    </section>
  );
}
