"use client";

import { useEffect, useState } from "react";
import { CHARACTERS, CHARACTER_IDS, GAMES } from "@/lib/characters";
import { CHANNEL_LABELS, SHARE_CHANNELS, VARIANTS, VARIANT_LABELS, type Variant } from "@/lib/experiment";
import type { Receipt } from "@/lib/receipt";
import DailyChart, { SERIES_VAR, SHORT } from "./DailyChart";
import { DecisionCard, GuardrailList, IntegrityCard, LogList } from "./ReceiptParts";

const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;

/** The public experiment receipt. Everything here comes from /api/stats and refreshes every 15 seconds. */
export default function ResultsDashboard() {
  const [data, setData] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as Receipt;
        if (alive) {
          setData(json);
          setError("");
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "failed to load");
      }
    };
    void load();
    const timer = setInterval(load, 15000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  if (!data) {
    return (
      <div className="shell wide" style={{ padding: 0 }}>
        <h1 className="page">Experiment receipt</h1>
        {error ? <p className="warn">Could not load the receipt: {error}</p> : <p className="small">Loading…</p>}
      </div>
    );
  }

  const pre = data.config.preRegistration;
  const stats = data.stats;
  const leader = stats.variants.reduce((a, b) => (b.probBest > a.probBest ? b : a));
  const maxChar = Math.max(1, ...Object.values(data.counts.characters));
  const totalShared = stats.variants.reduce((s, v) => s + v.converted, 0);
  const totalReferred = stats.variants.reduce((s, v) => s + v.secondary, 0);

  return (
    <div className="shell wide" style={{ padding: 0 }}>
      <p className="small" style={{ margin: 0 }}>
        Experiment receipt · flag <code>{data.config.flag}</code> on Flagsmith
      </p>
      <h1 className="page">{data.config.title}</h1>
      <div className="kit-banner">
        <strong>What is this page?</strong> Flagsmith runs the experiment and reports the winner. This receipt shows why
        that result can be trusted: the plan written before launch (and proof it wasn&apos;t edited), the raw counts, the
        math, the safety checks, and every decision with who made it. It&apos;s built with <strong>Experiment Receipts</strong>,
        a small open-source kit in this repo that any Flagsmith team can reuse.
      </div>
      {error && <p className="warn">Refresh failed ({error}); showing the last loaded numbers.</p>}

      <h2 className="section">Decision</h2>
      <DecisionCard receipt={data} />

      <h2 className="section">The plan, written before launch</h2>
      <dl className="card prereg">
        <dt>Question</dt>
        <dd>{pre.question}</dd>
        <dt>Hypothesis</dt>
        <dd>{pre.hypothesis}</dd>
        <dt>Primary metric · {pre.primaryMetric.event}</dt>
        <dd>{pre.primaryMetric.description}</dd>
        {pre.secondaryMetric && (
          <>
            <dt>Secondary metric · {pre.secondaryMetric.event}</dt>
            <dd>{pre.secondaryMetric.description}</dd>
          </>
        )}
        <dt>Who is in the test</dt>
        <dd>
          {pre.population} {pre.exposure}
        </dd>
        <dt>Decision rule</dt>
        <dd>{pre.decisionRule}</dd>
        <dt>Window</dt>
        <dd>
          {new Date(pre.window.start).toLocaleString()} → {new Date(pre.window.end).toLocaleString()}
        </dd>
      </dl>
      <div style={{ marginTop: 10 }}>
        <IntegrityCard receipt={data} />
      </div>

      <h2 className="section">Overview</h2>
      <div className="grid cols-3">
        <div className="card">
          <p className="stat-label">Visitors in the test</p>
          <p className="stat-value">{stats.totalExposed}</p>
          <p className="small">saw their result inside the experiment</p>
        </div>
        <div className="card">
          <p className="stat-label">Most likely best right now</p>
          <p className="stat-value" style={{ fontSize: 22 }}>
            {stats.totalExposed ? VARIANT_LABELS[leader.key as Variant].split(" · ")[0] : "—"}
          </p>
          <p className="small">{stats.totalExposed ? `${pct(leader.probBest)} chance` : "No data yet"}</p>
        </div>
        <div className="card">
          <p className="stat-label">Shares → friends who opened the link</p>
          <p className="stat-value">
            {totalShared} → {totalReferred}
          </p>
          <p className="small">real people reached by the shares</p>
        </div>
      </div>

      <h2 className="section">By version</h2>
      <div className="grid cols-3">
        {stats.variants.map((v) => (
          <div key={v.key} className={`card variant-card ${leader.key === v.key && stats.totalExposed ? "leader" : ""}`}>
            <h4>
              <span className="swatch" style={{ background: SERIES_VAR[v.key as Variant] }} />
              {VARIANT_LABELS[v.key as Variant]}
            </h4>
            <div className="kv">
              <span>Saw result</span>
              <span>{v.exposed}</span>
            </div>
            <div className="kv">
              <span>Shared</span>
              <span>{v.converted}</span>
            </div>
            <div className="kv">
              <span>Share rate</span>
              <strong>{pct(v.rate)}</strong>
            </div>
            <div className="kv">
              <span>95% interval</span>
              <span>
                {pct(v.interval[0], 0)} – {pct(v.interval[1], 0)}
              </span>
            </div>
            <div className="kv">
              <span>Friends who opened the link</span>
              <span>
                {v.secondary} ({v.secondaryPerExposed.toFixed(2)} per visitor)
              </span>
            </div>
            <div className="kv">
              <span>Chance to beat A</span>
              <span>{v.probBeatsControl === null ? "baseline" : pct(v.probBeatsControl)}</span>
            </div>
            <div className="kv">
              <span>Chance to be best</span>
              <span>{pct(v.probBest)}</span>
            </div>
            <div className="bar">
              <div style={{ width: pct(v.probBest) }} />
            </div>
          </div>
        ))}
      </div>

      <h2 className="section">Guardrails (automatic safety checks)</h2>
      <GuardrailList receipt={data} />

      <h2 className="section">Share rate over time</h2>
      <div className="card">
        <DailyChart daily={data.counts.daily} />
      </div>

      <h2 className="section">Funnel</h2>
      <div className="card funnel">
        {[
          { label: "Started the quiz", value: data.counts.started },
          { label: "Saw their result", value: stats.totalExposed },
          { label: "Shared", value: totalShared },
          { label: "Friends who opened it", value: totalReferred },
        ].map((step, idx, all) => {
          const top = Math.max(1, all[0].value, all[1].value);
          return (
            <div key={step.label} className="step">
              <span>{step.label}</span>
              <div className="track">
                <div style={{ width: `${(step.value / top) * 100}%` }} />
              </div>
              <span style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                {step.value}
                {idx > 0 && all[idx - 1].value > 0 ? ` · ${pct(step.value / all[idx - 1].value, 0)}` : ""}
              </span>
            </div>
          );
        })}
        <p className="small" style={{ margin: 0 }}>
          Each step&apos;s percentage is of the step above. Everyone sees the same quiz; the versions differ only after
          &quot;Saw their result&quot;.
        </p>
      </div>

      <h2 className="section">Where shares went</h2>
      <div className="card scroll-x">
        <table className="table">
          <thead>
            <tr>
              <th>Channel</th>
              {VARIANTS.map((v) => (
                <th key={v} className="num">
                  <span className="swatch" style={{ background: SERIES_VAR[v] }} />
                  {SHORT[v]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SHARE_CHANNELS.map((c) => (
              <tr key={c}>
                <td>{CHANNEL_LABELS[c]}</td>
                {VARIANTS.map((v) => (
                  <td key={v} className="num">
                    {data.counts.channels[v][c]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small" style={{ marginBottom: 0 }}>
          Unique visitors per channel. One visitor can use more than one channel. The card and story options only exist in C.
        </p>
      </div>

      <h2 className="section">Decision log</h2>
      <LogList log={data.log} />

      <h2 className="section">Who people got</h2>
      <div className="card">
        {CHARACTER_IDS.map((id) => (
          <div key={id} style={{ marginBottom: 10 }}>
            <div className="kv" style={{ borderBottom: 0, padding: 0 }}>
              <span>
                {CHARACTERS[id].emoji} {CHARACTERS[id].name} <span className="small">· {GAMES[CHARACTERS[id].game].badge}</span>
              </span>
              <span>{data.counts.characters[id]}</span>
            </div>
            <div className="bar" style={{ marginTop: 4 }}>
              <div style={{ width: `${(data.counts.characters[id] / maxChar) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>

      <h2 className="section">How these numbers are made</h2>
      <div className="card small" style={{ lineHeight: 1.6 }}>
        Counts are unique visitors (an anonymous ID in the browser), so reloads and double clicks never count twice. Only
        visitors that Flagsmith actually assigned are counted; kill-switch and post-ship visitors are not. Each version&apos;s
        share rate gets a Beta(1, 1) prior and the chances come from 20,000 simulated draws. The split check is a chi-square
        test against the planned 34/33/33. Flagsmith&apos;s own win probability is the official result; this page should agree
        with it.
        <br />
        Storage: {data.counts.storage}. Last event:{" "}
        {data.counts.lastEventAt ? new Date(data.counts.lastEventAt).toLocaleString() : "none yet"}. Updated{" "}
        {new Date(data.generatedAt).toLocaleTimeString()}. <a href="/api/export">Download the counts as CSV</a> or the{" "}
        <a href="/api/stats">full receipt as JSON</a>.
      </div>
      <p style={{ marginTop: 24 }}>
        <a href="/">← Take the quiz</a>
      </p>
    </div>
  );
}
