"use client";

const KEY = "vice-check:visitor-id";
let memoryId: string | null = null;

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return `v_${crypto.randomUUID()}`;
  return `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

/**
 * A stable anonymous ID for this browser. Flagsmith Experimentation needs an identity
 * for every exposure and event, and the same ID must be used for both.
 */
export function getVisitorId(): string {
  if (memoryId) return memoryId;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored) return (memoryId = stored);
    const id = newId();
    window.localStorage.setItem(KEY, id);
    return (memoryId = id);
  } catch {
    // Private mode or blocked storage: keep one ID for this page load.
    return (memoryId = newId());
  }
}
