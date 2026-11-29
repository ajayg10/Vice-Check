"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CHARACTERS, GAME_ORDER, GAMES, charactersByGame, type CharacterId, type Game } from "@/lib/characters";
import { EVENTS, isVariant, type Variant } from "@/lib/experiment";
import { flushFlagsmithEvents, getShareVariant, initFlagsmith, type Assignment } from "@/lib/flagsmith";
import { QUESTIONS, scoreAnswers } from "@/lib/questions";
import { track } from "@/lib/track";
import { getVisitorId } from "@/lib/visitor";
import { SLOTS } from "@/lib/images";
import ResultView, { Backdrop, Portrait } from "./ResultView";

type Stage = "intro" | "loading" | "quiz" | "result";

const LOADING_MS = 1100;
const PRESS_MS = 180;
const STARS = 5;
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Quiz() {
  const params = useSearchParams();
  const preview = params.get("preview");
  const previewVariant: Variant | null = isVariant(preview) ? preview : null;
  const debug = params.get("debug") === "1" || previewVariant !== null;

  const [stage, setStage] = useState<Stage>("intro");
  const [answers, setAnswers] = useState<number[]>([]);
  const [character, setCharacter] = useState<CharacterId | null>(null);
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const referralLogged = useRef(false);
  const [era, setEra] = useState<Game>("VI");
  const [tip, setTip] = useState("");
  const [pressing, setPressing] = useState<number | null>(null);
  const answerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const pressRef = useRef<(index: number) => void>(() => undefined);

  // Warm up Flagsmith while the visitor reads the intro, and flush batched events when the tab hides.
  useEffect(() => {
    if (previewVariant) return;
    void initFlagsmith();
    const onHide = () => document.visibilityState === "hidden" && flushFlagsmithEvents();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [previewVariant]);

  // Someone opened a shared link: credit the variant that produced the share (our secondary metric).
  useEffect(() => {
    const ref = params.get("ref");
    const from = params.get("from");
    if (previewVariant || referralLogged.current || !isVariant(ref) || !from || from === getVisitorId()) return;
    referralLogged.current = true;
    track(EVENTS.referredVisit, ref);
  }, [params, previewVariant]);

  function start() {
    const game = GAME_ORDER[Math.floor(Math.random() * GAME_ORDER.length)];
    const tips = GAMES[game].tips;
    setEra(game);
    setTip(tips[Math.floor(Math.random() * tips.length)]);
    setStage("loading");
    setAnswers([]);
    setPressing(null);
    if (!previewVariant) track(EVENTS.quizStarted, null);
  }

  // Title screen: Enter starts, like "PRESS ENTER" (only when focus isn't on a link or another control).
  const startRef = useRef(start);
  startRef.current = start;
  useEffect(() => {
    if (stage !== "intro") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const el = document.activeElement;
      if (el && el !== document.body && el.closest("a, button, input, textarea, select")) return;
      e.preventDefault();
      startRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);

  // Loading screen: short, and any key or the Skip button skips it.
  useEffect(() => {
    if (stage !== "loading") return;
    const go = () => setStage("quiz");
    const timer = setTimeout(go, reducedMotion() ? 300 : LOADING_MS);
    window.addEventListener("keydown", go);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", go);
    };
  }, [stage]);

  // Every new screen starts at the top (results come after a long scroll on phones).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  // Keyboard users land on the new question after each answer.
  useEffect(() => {
    if (stage === "quiz") questionRef.current?.focus();
  }, [stage, answers.length]);

  // Keys 1-4 pick an answer; arrow keys move between answers (Enter/Space press the focused one).
  useEffect(() => {
    if (stage !== "quiz") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) {
        e.preventDefault();
        pressRef.current(n - 1);
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const buttons = answerRefs.current.filter(Boolean) as HTMLButtonElement[];
      const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = current < 0 ? 0 : (current + (e.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage]);

  /** Play the short press animation, then answer. Ignores presses while one is running. */
  function press(index: number) {
    if (pressing !== null || !QUESTIONS[answers.length]?.answers[index]) return;
    setPressing(index);
    setTimeout(
      () => {
        setPressing(null);
        void choose(index);
      },
      reducedMotion() ? 0 : PRESS_MS,
    );
  }
  pressRef.current = press;

  async function choose(index: number) {
    const next = [...answers, index];
    setAnswers(next);
    if (next.length < QUESTIONS.length) return;

    const result = scoreAnswers(next);
    setCharacter(result);
    setStage("result");

    if (previewVariant) {
      setAssignment({ variant: previewVariant, source: "fallback" });
      return;
    }
    // The exposure: the share UI is about to be on screen, so ask Flagsmith which version to show.
    const got = await getShareVariant();
    setAssignment(got);
    // Only real experiment assignments are data. Kill switch, shipped and fallback visitors are not in the test.
    if (got.source === "flagsmith") track(EVENTS.exposed, got.variant, { character: result });
  }

  if (stage === "intro") {
    return (
      <section className="screen screen--title">
        <Backdrop slot={SLOTS.title} variant="title" />
        <div className="title-block">
          <p className="title-kicker">A fan-made personality quiz</p>
          <h1 className="logo">
            <span className="logo-line">Vice</span> <span className="logo-line">Check</span>
          </h1>
          <p className="lead">Twelve questions. One verdict. Which GTA character are you really?</p>
          <button className="btn btn-start" onClick={start}>
            Press start
          </button>
          <p className="small key-hint">or press Enter</p>
          <p className="small title-note">20 characters from San Andreas to GTA 6. No sign-up, about a minute.</p>
        </div>

        <div className="roster">
          <h2 className="roster-title">Character select</h2>
          {charactersByGame().map(({ game, characters }) => (
            <div key={game.id} className="roster-row">
              <h3 className="roster-game">
                <span className="game-badge">{game.badge}</span> {game.title}
              </h3>
              <ul className="roster-tiles">
                {characters.map((c) => (
                  <li key={c.id} className="roster-tile">
                    <Portrait character={c} size="tile" />
                    <span className="roster-name">{c.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (stage === "loading") {
    return (
      <section className="screen screen--loading" aria-busy>
        <Backdrop slot={SLOTS.loading(era)} variant={`loading-${era.toLowerCase()}`} />
        <div className="loading">
          <p className="loading-era">
            <span className="game-badge">{GAMES[era].badge}</span> {GAMES[era].city}
          </p>
          <p className="loading-tip">{tip}</p>
          <div className="loading-row">
            <span className="spinner" aria-hidden />
            <span role="status">Loading…</span>
            <button className="btn secondary btn-small" onClick={() => setStage("quiz")}>
              Skip
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (stage === "quiz") {
    const q = QUESTIONS[answers.length];
    const stars = Math.round((answers.length / QUESTIONS.length) * STARS);
    return (
      <section className="screen screen--quiz">
        <Backdrop slot={SLOTS.quiz} variant="quiz" />
        <div className="mission-hud">
          <p className="qnum">
            Mission {answers.length + 1}/{QUESTIONS.length}
          </p>
          <span className="wanted" aria-hidden>
            {Array.from({ length: STARS }, (_, i) => (
              <span key={i} className={i < stars ? "star on" : "star"}>
                ★
              </span>
            ))}
          </span>
        </div>
        <div className="progress" aria-hidden>
          <div style={{ width: `${(answers.length / QUESTIONS.length) * 100}%` }} />
        </div>
        <h2 className="question" ref={questionRef} tabIndex={-1}>
          <span>{q.prompt}</span>
        </h2>
        <div className="answers">
          {q.answers.map((a, i) => (
            <button
              key={a.text}
              ref={(el) => {
                answerRefs.current[i] = el;
              }}
              className={pressing === i ? "answer pressed" : "answer"}
              disabled={pressing !== null && pressing !== i}
              onClick={() => press(i)}
            >
              <span className="glyph" aria-hidden>
                {i + 1}
              </span>
              <span className="answer-text">{a.text}</span>
            </button>
          ))}
        </div>
        <p className="small key-hint">Keyboard: press 1–4, or use the arrow keys and Enter.</p>
      </section>
    );
  }

  if (!character) return null;
  return (
    <ResultView
      character={CHARACTERS[character]}
      assignment={assignment}
      debug={debug}
      preview={previewVariant !== null}
      onRetake={start}
    />
  );
}
