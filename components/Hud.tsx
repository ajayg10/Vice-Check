"use client";

import { useEffect, useState } from "react";

/** Decorative game HUD: day/clock readout and a minimap ring. Hidden from assistive tech. */
export default function Hud() {
  const [now, setNow] = useState("");

  useEffect(() => {
    const tick = () =>
      setNow(new Date().toLocaleString("en-US", { weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).toUpperCase());
    tick();
    const timer = setInterval(tick, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hud" aria-hidden>
      <span className="hud-clock">{now || " "}</span>
      <span className="hud-radar">
        <span className="hud-radar-sweep" />
        <span className="hud-radar-dot" />
      </span>
    </div>
  );
}
