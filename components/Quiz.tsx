"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CHARACTERS, type CharacterId } from "@/lib/characters";
import { EVENTS, isVariant, type Variant } from "@/lib/experiment";
import { flushFlagsmithEvents, getShareVariant, initFlagsmith, type Assignment } from "@/lib/flagsmith";
import { QUESTIONS, scoreAnswers } from "@/lib/questions";
import { track } from "@/lib/track";
import { getVisitorId } from "@/lib/visitor";
import ResultView from "./ResultView";

type Stage = "intro" | "quiz" | "result";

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
    setStage("quiz");
    setAnswers([]);
    if (!previewVariant) track(EVENTS.quizStarted, null);
  }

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
      <section>
        <h1 className="logo">VICE CHECK</h1>
        <p className="lead">Eight questions. One verdict. Which GTA 6 type are you really?</p>
        <div className="card">
          <p style={{ marginTop: 0, fontSize: 40 }}>
            {Object.values(CHARACTERS).map((c) => c.emoji).join(" ")}
          </p>
          <p style={{ color: "var(--muted)", lineHeight: 1.5 }}>
            Jason, Lucia, or one of the city&apos;s other legends. No sign-up, takes about a minute.
          </p>
          <button className="btn block" onClick={start}>
            Start the quiz
          </button>
        </div>
      </section>
    );
  }

  if (stage === "quiz") {
    const q = QUESTIONS[answers.length];
    return (
      <section className="card">
        <div className="progress" aria-hidden>
          <div style={{ width: `${(answers.length / QUESTIONS.length) * 100}%` }} />
        </div>
        <p className="qnum">
          Question {answers.length + 1} of {QUESTIONS.length}
        </p>
        <h2 className="question">{q.prompt}</h2>
        <div className="answers">
          {q.answers.map((a, i) => (
            <button key={a.text} className="answer" onClick={() => void choose(i)}>
              {a.text}
            </button>
          ))}
        </div>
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
