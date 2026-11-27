"use client";

import { useCallback, useEffect, useState } from "react";
import { KILL_SWITCH_FLAG, SHIP_FLAGS, VARIANT_LABELS, type Variant } from "@/lib/experiment";
import type { Receipt } from "@/lib/receipt";
import { DecisionCard, LogList } from "./ReceiptParts";

const TOKEN_KEY = "vice-check:admin-token";
type FlagStates = { adminConfigured: boolean; flags: Record<string, { enabled: boolean } | { error: string }> };

function readToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Human-in-the-loop: approve the winner, flip the kill switch, re-arm guardrails. */
export default function ControlPanel() {
  const [token, setToken] = useState("");
  const [draft, setDraft] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [flags, setFlags] = useState<FlagStates | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reason, setReason] = useState("");
  const [force, setForce] = useState(false);

  useEffect(() => setToken(readToken()), []);

  const refresh = useCallback(async () => {
    const r = await fetch("/api/stats", { cache: "no-store" });
    if (r.ok) setReceipt((await r.json()) as Receipt);
    if (!token) return;
    const f = await fetch("/api/control", { headers: { "x-admin-token": token }, cache: "no-store" });
    if (f.status === 401) {
      setMessage((await f.json()).error);
      setFlags(null);
      return;
    }
    if (f.ok) setFlags((await f.json()) as FlagStates);
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function act(action: string, variant?: Variant) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/api/control", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": token },
        body: JSON.stringify({ action, variant, reason, force }),
      });
      const json = await res.json();
      setMessage(res.ok ? `Done: ${action}${variant ? ` ${variant}` : ""}.` : json.error);
      if (res.ok) {
        setReason("");
        setForce(false);
      }
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
      await refresh();
    }
  }

  if (!token) {
    return (
      <div className="shell" style={{ padding: 0 }}>
        <h1 className="page">Control room</h1>
        <p className="small">For the experiment owner. Enter the ADMIN_TOKEN set on the server.</p>
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              sessionStorage.setItem(TOKEN_KEY, draft);
            } catch {
              /* still works for this page */
            }
            setToken(draft);
          }}
        >
          <input className="input" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Admin token" autoComplete="off" />
          <button className="btn block" style={{ marginTop: 10 }} disabled={!draft}>
            Open
          </button>
        </form>
      </div>
    );
  }

  const flagState = (name: string) => {
    const f = flags?.flags[name];
    if (!f) return "—";
    return "error" in f ? `error: ${f.error}` : f.enabled ? "ON" : "off";
  };
  const candidate = receipt?.decision.candidate as Variant | null | undefined;

  return (
    <div className="shell wide" style={{ padding: 0 }}>
      <h1 className="page">Control room</h1>
      <p className="small">
        Guardrails flip the kill switch on their own. Shipping a winner always needs you. Every action here is written to
        the public decision log on <a href="/results">/results</a>.
      </p>
      {message && <p className="card" role="status">{message}</p>}

      {receipt && (
        <>
          <h2 className="section">What the rule says</h2>
          <DecisionCard receipt={receipt} />
        </>
      )}

      <h2 className="section">Flags in Flagsmith (live)</h2>
      <div className="card">
        {flags && !flags.adminConfigured && (
          <p className="warn">FLAGSMITH_ADMIN_API_KEY is not set, so this page can read the receipt but not change flags.</p>
        )}
        <div className="kv">
          <span>
            Kill switch <code>{KILL_SWITCH_FLAG}</code>
          </span>
          <strong>{flagState(KILL_SWITCH_FLAG)}</strong>
        </div>
        {Object.entries(SHIP_FLAGS).map(([v, name]) => (
          <div className="kv" key={name}>
            <span>
              Ship {v} <code>{name}</code>
            </span>
            <strong>{flagState(name)}</strong>
          </div>
        ))}
      </div>

      <h2 className="section">Actions</h2>
      <div className="card">
        <label className="small" htmlFor="reason">
          Note for the public log (required when going against the recommendation)
        </label>
        <input id="reason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why are you doing this?" />
        <div className="row">
          {(Object.keys(SHIP_FLAGS) as Variant[]).map((v) => (
            <button
              key={v}
              className={`btn ${candidate === v && receipt?.decision.status === "ship" ? "" : "secondary"}`}
              disabled={busy}
              onClick={() => void act("ship", v)}
            >
              Ship {VARIANT_LABELS[v].split(" · ")[0]}
            </button>
          ))}
          <button className="btn secondary" disabled={busy} onClick={() => void act("unship")}>
            Un-ship
          </button>
        </div>
        <label className="small" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
          <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
          I&apos;m shipping against the recommendation, and my reason above will be public.
        </label>
        <div className="row">
          <button className="btn secondary" disabled={busy} onClick={() => void act("kill_on")}>
            Kill switch ON
          </button>
          <button className="btn secondary" disabled={busy} onClick={() => void act("kill_off")}>
            Kill switch off (resume)
          </button>
          <button className="btn secondary" disabled={busy} onClick={() => void act("run_guardrails")}>
            Run guardrails now
          </button>
          <button className="btn secondary" disabled={busy} onClick={() => void act("reset_guardrails")}>
            Re-arm guardrails
          </button>
        </div>
        {receipt && !receipt.lock && (
          <div className="row">
            <button
              className="btn secondary"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Delete all counts collected so far? Only possible before the experiment window opens.")) void act("reset_data");
              }}
            >
              Reset test data (before launch only)
            </button>
          </div>
        )}
      </div>

      {receipt && (
        <>
          <h2 className="section">Decision log</h2>
          <LogList log={receipt.log} />
        </>
      )}

      <p style={{ marginTop: 24 }}>
        <button
          className="btn secondary"
          onClick={() => {
            try {
              sessionStorage.removeItem(TOKEN_KEY);
            } catch {
              /* ignore */
            }
            setToken("");
            setFlags(null);
          }}
        >
          Lock
        </button>
      </p>
    </div>
  );
}
