"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { GAMES, type Character } from "@/lib/characters";
import { VARIANT_LABELS } from "@/lib/experiment";
import type { Assignment } from "@/lib/flagsmith";
import { imageFor, SLOTS } from "@/lib/images";
import ShareCta from "./ShareCta";

/** Full-screen poster background: CSS gradient + grain always, the image on top once it exists. */
export function Backdrop({ slot, variant }: { slot: string; variant: string }) {
  const src = imageFor(slot);
  return (
    <div className={`backdrop backdrop--${variant}`} aria-hidden>
      {src && <Image className="backdrop-img" src={src} alt="" fill sizes="100vw" priority />}
    </div>
  );
}

/** The character's two colours, as CSS variables (they're data, so they can't live in the stylesheet). */
export const charColors = (c: Character) => ({ "--c1": c.colors[0], "--c2": c.colors[1] }) as CSSProperties;

/** Portrait tile: the art once it exists, otherwise the emoji on the character's gradient. */
export function Portrait({ character, size }: { character: Character; size: "tile" | "hero" }) {
  const src = imageFor(SLOTS.character(character.id));
  return (
    <span className={`portrait portrait--${size}`} style={charColors(character)} aria-hidden>
      {src ? (
        <Image src={src} alt="" fill sizes={size === "hero" ? "(max-width: 640px) 40vw, 240px" : "96px"} className="portrait-img" />
      ) : (
        <span className="portrait-emoji">{character.emoji}</span>
      )}
    </span>
  );
}

/** Decorative cash counter that ticks up to a per-character amount. */
function Cash({ character }: { character: Character }) {
  const target = 10000 + ([...character.id].reduce((s, ch) => s + ch.charCodeAt(0), 0) * 977) % 90000;
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / 1400);
      setValue(Math.round(target * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return (
    <span className="cash" aria-hidden>
      ${value.toLocaleString("en-US")}
    </span>
  );
}

export function ResultHero({ character, kicker }: { character: Character; kicker: string }) {
  const game = GAMES[character.game];
  return (
    <div className="result-hero" style={charColors(character)}>
      <div className="result-top">
        <Portrait character={character} size="hero" />
        <div className="result-id">
          <span className="game-badge">
            {game.badge} <span className="game-badge-city">· {game.city}</span>
          </span>
          <p className="kicker">{kicker}</p>
          <h2 className="result-name">{character.name}</h2>
          <p className="tagline">{character.tagline}</p>
        </div>
      </div>
      <p className="result-desc">{character.description}</p>
      <ul className="chips" aria-label="Traits">
        {character.traits.map((t) => (
          <li key={t} className="chip">
            {t}
          </li>
        ))}
      </ul>
      <Cash character={character} />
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
    <section className="screen screen--result">
      <Backdrop slot={SLOTS.passed} variant="passed" />
      {debug && assignment && (
        <span className="badge">
          {preview ? "preview (not tracked)" : `variant from ${assignment.source}`}: {VARIANT_LABELS[assignment.variant]}
        </span>
      )}
      <div className="passed" role="status">
        <span className="passed-title">Mission passed</span>
        <span className="passed-respect">Respect +</span>
      </div>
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
