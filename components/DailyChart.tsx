"use client";

import { useState } from "react";
import { VARIANTS, VARIANT_LABELS, type Variant } from "@/lib/experiment";
import type { DailyPoint } from "@/lib/store";

/** Validated categorical slots (dark surface): see globals.css --series-*. */
export const SERIES_VAR: Record<Variant, string> = {
  control: "var(--series-1)",
  tag_friend: "var(--series-2)",
  ready_card: "var(--series-3)",
};
export const SHORT: Record<Variant, string> = { control: "A", tag_friend: "B", ready_card: "C" };

const W = 640;
const H = 240;
const PAD = { top: 16, right: 44, bottom: 28, left: 44 };

/** Cumulative share rate per version, day by day: shows whether a lead is stable or noise. */
export default function DailyChart({ daily }: { daily: DailyPoint[] }) {
  const [hover, setHover] = useState<number | null>(null);

  // Cumulative so early days with tiny samples don't swing the line wildly.
  const series = VARIANTS.map((v) => {
    let exposed = 0;
    let shared = 0;
    return {
      variant: v,
      points: daily.map((d) => {
        exposed += d.exposed[v];
        shared += Math.min(d.shared[v], d.exposed[v]);
        return { day: d.day, exposed, shared, rate: exposed ? shared / exposed : null };
      }),
    };
  });

  if (daily.length === 0) return <p className="small">The chart appears after the first visitor sees a result.</p>;

  const maxRate = Math.max(0.05, ...series.flatMap((s) => s.points.map((p) => p.rate ?? 0)));
  const yMax = Math.ceil(maxRate * 10) / 10 || 0.1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (daily.length === 1 ? innerW / 2 : (i / (daily.length - 1)) * innerW);
  const y = (r: number) => PAD.top + innerH - (r / yMax) * innerH;
  const ticks = [0, yMax / 2, yMax];
  const label = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <div className="chart">
      <div className="legend" aria-hidden>
        {VARIANTS.map((v) => (
          <span key={v}>
            <i style={{ background: SERIES_VAR[v] }} /> {VARIANT_LABELS[v].split(" · ")[0]} · {VARIANT_LABELS[v].split(" · ")[1]}
          </span>
        ))}
      </div>
      <div style={{ position: "relative" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          role="img"
          aria-label="Cumulative share rate per version by day"
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="axis">
                {Math.round(t * 100)}%
              </text>
            </g>
          ))}
          {daily.map((d, i) => (
            <text key={d.day} x={x(i)} y={H - 8} textAnchor="middle" className="axis">
              {label(d.day)}
            </text>
          ))}
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--muted)" strokeWidth={1} strokeDasharray="3 3" />
          )}
          {series.map((s) => {
            const pts = s.points.map((p, i) => (p.rate === null ? null : ([x(i), y(p.rate)] as const)));
            // Break the line where a version had no visitors yet.
            let path = "";
            let drawing = false;
            for (const p of pts) {
              if (!p) {
                drawing = false;
                continue;
              }
              path += `${drawing ? "L" : "M"}${p[0]},${p[1]} `;
              drawing = true;
            }
            const lastIdx = s.points.map((p) => p.rate !== null).lastIndexOf(true);
            return (
              <g key={s.variant}>
                <path d={path.trim()} fill="none" stroke={SERIES_VAR[s.variant]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {pts.map((p, i) =>
                  p ? <circle key={i} cx={p[0]} cy={p[1]} r={4} fill={SERIES_VAR[s.variant]} stroke="var(--panel)" strokeWidth={2} /> : null,
                )}
                {lastIdx >= 0 && (
                  <text x={x(lastIdx) + 8} y={y(s.points[lastIdx].rate ?? 0) + 4} className="direct-label">
                    {SHORT[s.variant]}
                  </text>
                )}
              </g>
            );
          })}
          {/* Hit targets wider than the marks: one column per day. */}
          {daily.map((d, i) => {
            const half = daily.length === 1 ? innerW / 2 : innerW / (daily.length - 1) / 2;
            return (
              <rect
                key={d.day}
                x={x(i) - half}
                y={PAD.top}
                width={half * 2}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
                onTouchStart={() => setHover(i)}
              />
            );
          })}
        </svg>
        {hover !== null && (
          <div className="tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
            <strong>{label(daily[hover].day)}</strong> (running total)
            {series.map((s) => {
              const p = s.points[hover];
              return (
                <div key={s.variant} className="tt-row">
                  <i style={{ background: SERIES_VAR[s.variant] }} />
                  <span>{SHORT[s.variant]}</span>
                  <span>{p.rate === null ? "—" : `${(p.rate * 100).toFixed(1)}%`}</span>
                  <span className="small">
                    {p.shared}/{p.exposed}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <details className="small" style={{ marginTop: 8 }}>
        <summary>Show as table</summary>
        <table className="table">
          <thead>
            <tr>
              <th>Day</th>
              {VARIANTS.map((v) => (
                <th key={v}>{SHORT[v]} saw / shared (that day)</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {daily.map((d) => (
              <tr key={d.day}>
                <td>{d.day}</td>
                {VARIANTS.map((v) => (
                  <td key={v}>
                    {d.exposed[v]} / {d.shared[v]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
