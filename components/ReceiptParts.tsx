"use client";

import type { Receipt } from "@/lib/receipt";
import type { DecisionStatus } from "@/receipts/types";

const STATUS: Record<DecisionStatus, { icon: string; label: string; cls: string }> = {
  collecting: { icon: "⏳", label: "Collecting data", cls: "" },
  ship: { icon: "✅", label: "Ready to ship (awaiting approval)", cls: "ok" },
  keep_control: { icon: "↩️", label: "Keep control", cls: "" },
  blocked: { icon: "⛔", label: "Blocked by a guardrail", cls: "warn" },
};

export function DecisionCard({ receipt }: { receipt: Receipt }) {
  const s = STATUS[receipt.decision.status];
  return (
    <div className="card">
      <p className={`stat-value ${s.cls}`} style={{ fontSize: 22 }}>
        <span aria-hidden>{s.icon}</span> {s.label}
      </p>
      <p style={{ margin: "6px 0 14px" }}>{receipt.decision.summary}</p>
      <ul className="checks">
        {receipt.decision.checks.map((c) => (
          <li key={c.label}>
            <span className={c.pass ? "ok" : "warn"} aria-label={c.pass ? "pass" : "not yet"}>
              {c.pass ? "✓" : "✗"}
            </span>
            <span>
              {c.label}
              <span className="small"> · {c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function IntegrityCard({ receipt }: { receipt: Receipt }) {
  const { integrity, lock, fingerprint } = receipt;
  return (
    <div className="card small" style={{ lineHeight: 1.6 }}>
      <strong className={integrity === "changed" ? "warn" : integrity === "matches" ? "ok" : ""}>
        {integrity === "matches" && "✓ Unchanged since launch"}
        {integrity === "changed" && "⚠ Edited after launch"}
        {integrity === "not_locked" && "Not locked yet"}
      </strong>
      <br />
      Fingerprint (SHA-256 of the pre-registration and decision rules): <code className="hash">{fingerprint}</code>
      <br />
      {lock ? (
        <>
          Locked at {new Date(lock.lockedAt).toLocaleString()} with <code className="hash">{lock.fingerprint.slice(0, 16)}…</code>
          {integrity === "changed" && " The text above no longer matches what was locked, so treat the result with suspicion."}
        </>
      ) : (
        <>It locks automatically at the first visitor after the window opens.</>
      )}
    </div>
  );
}

export function GuardrailList({ receipt }: { receipt: Receipt }) {
  return (
    <div className="card">
      <ul className="checks">
        {receipt.guardrails.map((g) => (
          <li key={g.id}>
            <span className={g.tripped ? "warn" : "ok"} aria-label={g.tripped ? "tripped" : "healthy"}>
              {g.tripped ? "⛔" : "✓"}
            </span>
            <span>
              <strong>{g.label}</strong>
              <span className="small"> · {g.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="small" style={{ marginBottom: 0 }}>
        When a guardrail trips, the server turns on the <code>{receipt.config.killSwitchFlag}</code> flag in Flagsmith through
        its API, everyone goes back to version A, and the action appears in the log below.
        {!receipt.adminConfigured && " (Admin API not configured here: actions are logged as dry runs.)"}
      </p>
    </div>
  );
}

export function LogList({ log }: { log: Receipt["log"] }) {
  if (!log.length) return <p className="small card">Nothing yet. Guardrail actions and approvals appear here.</p>;
  return (
    <div className="card scroll-x">
      <table className="table">
        <thead>
          <tr>
            <th>When</th>
            <th>Who</th>
            <th>Action</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {log.map((e, i) => (
            <tr key={`${e.at}-${i}`}>
              <td style={{ whiteSpace: "nowrap" }}>{new Date(e.at).toLocaleString()}</td>
              <td>{e.actor === "guardrail" ? "🤖 guardrail" : e.actor === "human" ? "🧑 owner" : "system"}</td>
              <td>
                {e.action}
                {!e.applied && <span className="small"> (not applied)</span>}
              </td>
              <td>{e.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
