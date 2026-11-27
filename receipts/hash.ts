import type { PreRegistration } from "./types";

/** JSON with sorted keys, so the same content always gives the same hash. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * SHA-256 fingerprint of the pre-registration plus the decision rules. It is stored at launch; if anyone
 * edits the hypothesis, metrics or thresholds afterwards, the fingerprint stops matching and the receipt says so.
 */
export async function fingerprint(input: { preRegistration: PreRegistration; decision: unknown; guardrails: unknown }): Promise<string> {
  const bytes = new TextEncoder().encode(stableStringify(input));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
