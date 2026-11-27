import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { CHARACTER_IDS, type CharacterId } from "./characters";
import type { LogEntry } from "@/receipts/types";
import { EVENTS, SHARE_CHANNELS, VARIANTS, type EventName, type ShareChannel, type Variant } from "./experiment";

/**
 * Our own copy of the experiment events, for the public /results page.
 * Flagsmith stays the source of truth for the decision; this lets anyone audit the raw counts.
 * Unique visitors are kept in sets, so a double click or a reload never counts twice.
 *
 * Production: Upstash Redis over REST. Local dev: a JSON file in .data/.
 */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const USE_REDIS = Boolean(REDIS_URL && REDIS_TOKEN);
const FILE = path.join(process.cwd(), ".data", "events.json");

/** "all" holds events that happen before a visitor has a variant (quiz_started). */
export type Bucket = Variant | "all";

const setKey = (bucket: Bucket, event: EventName) => `vq:set:${bucket}:${event}`;
const dayKey = (day: string, variant: Variant, event: EventName) => `vq:day:${day}:${variant}:${event}`;
const chanKey = (variant: Variant, channel: ShareChannel) => `vq:chan:${variant}:${channel}`;
const DAYS_KEY = "vq:days";
const CHARS_KEY = "vq:characters";
const LAST_KEY = "vq:last_event_at";

/** Events that get a per-day breakdown for the chart. */
const DAILY_EVENTS: EventName[] = [EVENTS.exposed, EVENTS.shareClicked];

type FileData = {
  sets: Record<string, string[]>;
  hashes: Record<string, Record<string, number>>;
  strings: Record<string, string>;
  lists: Record<string, string[]>;
  /** Expiry time (ms) per string key, for SET ... EX. */
  expires: Record<string, number>;
};

type Command = (string | number)[];

async function redis(commands: Command[]): Promise<unknown[]> {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis ${res.status}`);
  const rows = (await res.json()) as { result?: unknown; error?: string }[];
  return rows.map((row) => {
    if (row.error) throw new Error(row.error);
    return row.result;
  });
}

let fileLock: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileData> {
  try {
    const data = JSON.parse(await fs.readFile(FILE, "utf8")) as Partial<FileData>;
    return {
      sets: data.sets ?? {},
      hashes: data.hashes ?? {},
      strings: data.strings ?? {},
      lists: data.lists ?? {},
      expires: data.expires ?? {},
    };
  } catch {
    return { sets: {}, hashes: {}, strings: {}, lists: {}, expires: {} };
  }
}

/** Run the same Redis-style commands against the JSON file, so local dev behaves like production. */
async function fileCommands(commands: Command[], write: boolean): Promise<unknown[]> {
  const run = fileLock.then(async () => {
    const data = await readFile();
    const now = Date.now();
    for (const [k, at] of Object.entries(data.expires)) {
      if (at <= now) {
        delete data.strings[k];
        delete data.expires[k];
      }
    }
    const out = commands.map(([op, key, a, b, ...rest]) => {
      const k = String(key);
      switch (op) {
        case "SET": {
          const opts = [b, ...rest].map((o) => String(o).toUpperCase());
          if (opts.includes("NX") && k in data.strings) return null;
          data.strings[k] = String(a);
          const ex = opts.indexOf("EX");
          if (ex >= 0) data.expires[k] = now + Number([b, ...rest][ex + 1]) * 1000;
          return "OK";
        }
        case "LPUSH":
          (data.lists[k] ??= []).unshift(String(a));
          return data.lists[k].length;
        case "LTRIM":
          data.lists[k] = (data.lists[k] ?? []).slice(Number(a), Number(b) + 1);
          return "OK";
        case "LRANGE":
          return (data.lists[k] ?? []).slice(Number(a), Number(b) + 1);
        case "DEL": {
          const had = k in data.strings;
          delete data.strings[k];
          delete data.expires[k];
          return had ? 1 : 0;
        }
        case "SADD": {
          const set = new Set(data.sets[k] ?? []);
          const added = set.has(String(a)) ? 0 : 1;
          set.add(String(a));
          data.sets[k] = [...set];
          return added;
        }
        case "HINCRBY": {
          const h = (data.hashes[k] ??= {});
          h[String(a)] = (h[String(a)] ?? 0) + Number(b);
          return h[String(a)];
        }
        case "SCARD":
          return data.sets[k]?.length ?? 0;
        case "SMEMBERS":
          return data.sets[k] ?? [];
        case "HGETALL":
          return Object.entries(data.hashes[k] ?? {}).flat().map(String);
        case "GET":
          return data.strings[k] ?? null;
        default:
          throw new Error(`unsupported ${op}`);
      }
    });
    if (write) {
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(data));
    }
    return out;
  });
  fileLock = run.catch(() => undefined);
  return run;
}

const exec = (commands: Command[], write = false) => (USE_REDIS ? redis(commands) : fileCommands(commands, write));

/* ---------- Pre-registration lock, decision log, throttle ---------- */

const PREREG_KEY = "vq:prereg:fingerprint";
const PREREG_AT_KEY = "vq:prereg:locked_at";
const LOG_KEY = "vq:log";

export type PreRegLock = { fingerprint: string; lockedAt: string } | null;

/** Store the fingerprint once (first event inside the window). Later edits can't overwrite it. */
export async function lockPreRegistration(fingerprint: string): Promise<void> {
  const now = new Date().toISOString();
  await exec([["SET", PREREG_KEY, fingerprint, "NX"], ["SET", PREREG_AT_KEY, now, "NX"]], true);
}

export async function readPreRegLock(): Promise<PreRegLock> {
  const [fp, at] = await exec([["GET", PREREG_KEY], ["GET", PREREG_AT_KEY]]);
  return fp ? { fingerprint: String(fp), lockedAt: String(at ?? "") } : null;
}

/** Append-only decision log (newest first, last 200 kept). */
export async function appendLog(entry: LogEntry): Promise<void> {
  await exec([["LPUSH", LOG_KEY, JSON.stringify(entry)], ["LTRIM", LOG_KEY, 0, 199]], true);
}

export async function readLog(limit = 50): Promise<LogEntry[]> {
  const [rows] = await exec([["LRANGE", LOG_KEY, 0, limit - 1]]);
  return ((rows as string[] | null) ?? []).flatMap((row) => {
    try {
      return [JSON.parse(row) as LogEntry];
    } catch {
      return [];
    }
  });
}

/** True for the first caller in each `seconds` window (SET NX EX). */
export async function acquire(key: string, seconds: number): Promise<boolean> {
  const [res] = await exec([["SET", `vq:lock:${key}`, "1", "NX", "EX", seconds]], true);
  return res === "OK";
}

/** Remembers that a guardrail already acted, so it fires once per trip, not on every event. */
export async function markOnce(key: string): Promise<boolean> {
  const [res] = await exec([["SET", `vq:once:${key}`, new Date().toISOString(), "NX"]], true);
  return res === "OK";
}

export async function clearOnce(key: string): Promise<void> {
  await exec([["DEL", `vq:once:${key}`]], true);
}

/**
 * Wipe all counts (for smoke tests before launch). The decision log is kept, so the reset itself stays visible.
 * Callers must refuse once the pre-registration is locked.
 */
export async function resetData(): Promise<number> {
  if (USE_REDIS) {
    const [keys] = await redis([["KEYS", "vq:*"]]);
    const doomed = ((keys as string[] | null) ?? []).filter((k) => k !== LOG_KEY && !k.startsWith("vq:rl:"));
    for (let i = 0; i < doomed.length; i += 100) await redis([["DEL", ...doomed.slice(i, i + 100)]]);
    return doomed.length;
  }
  const run = fileLock.then(async () => {
    const data = await readFile();
    const removed = Object.keys(data.sets).length + Object.keys(data.hashes).length + Object.keys(data.strings).length;
    const fresh: FileData = { sets: {}, hashes: {}, strings: {}, lists: { [LOG_KEY]: data.lists[LOG_KEY] ?? [] }, expires: {} };
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(fresh));
    return removed;
  });
  fileLock = run.catch(() => undefined);
  return run;
}

export async function recordEvent(input: {
  visitorId: string;
  bucket: Bucket;
  event: EventName;
  character?: CharacterId;
  channel?: ShareChannel;
}): Promise<void> {
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const commands: Command[] = [["SADD", setKey(input.bucket, input.event), input.visitorId], ["SET", LAST_KEY, now.toISOString()]];

  if (input.bucket !== "all") {
    if (DAILY_EVENTS.includes(input.event)) {
      commands.push(["SADD", dayKey(day, input.bucket, input.event), input.visitorId], ["SADD", DAYS_KEY, day]);
    }
    if (input.event === EVENTS.shareClicked && input.channel) {
      commands.push(["SADD", chanKey(input.bucket, input.channel), input.visitorId]);
    }
  }

  const results = await exec(commands, true);
  // Count each visitor's character once, on their first exposure.
  if (input.event === EVENTS.exposed && input.character && results[0] === 1) {
    await exec([["HINCRBY", CHARS_KEY, input.character, 1]], true);
  }
}

export type DailyPoint = { day: string; exposed: Record<Variant, number>; shared: Record<Variant, number> };

export type Counts = {
  byVariant: Record<Variant, Record<EventName, number>>;
  /** Visitors who started the quiz (before any variant is assigned). */
  started: number;
  channels: Record<Variant, Record<ShareChannel, number>>;
  daily: DailyPoint[];
  characters: Record<CharacterId, number>;
  lastEventAt: string | null;
  storage: "redis" | "file";
};

const VARIANT_EVENTS: EventName[] = [EVENTS.exposed, EVENTS.shareClicked, EVENTS.referredVisit];

export async function readCounts(): Promise<Counts> {
  const zero = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

  const pairs = VARIANTS.flatMap((v) => VARIANT_EVENTS.map((e) => [v, e] as const));
  const chanPairs = VARIANTS.flatMap((v) => SHARE_CHANNELS.map((c) => [v, c] as const));
  const first = await exec([
    ...pairs.map(([v, e]): Command => ["SCARD", setKey(v, e)]),
    ...chanPairs.map(([v, c]): Command => ["SCARD", chanKey(v, c)]),
    ["SCARD", setKey("all", EVENTS.quizStarted)],
    ["HGETALL", CHARS_KEY],
    ["GET", LAST_KEY],
    ["SMEMBERS", DAYS_KEY],
  ]);

  const byVariant = Object.fromEntries(VARIANTS.map((v) => [v, zero(Object.values(EVENTS) as EventName[])])) as Counts["byVariant"];
  pairs.forEach(([v, e], i) => (byVariant[v][e] = Number(first[i] ?? 0)));

  const channels = Object.fromEntries(VARIANTS.map((v) => [v, zero(SHARE_CHANNELS)])) as Counts["channels"];
  let i = pairs.length;
  for (const [v, c] of chanPairs) channels[v][c] = Number(first[i++] ?? 0);

  const started = Number(first[i++] ?? 0);
  const characters = zero(CHARACTER_IDS);
  const hash = (first[i++] as string[] | null) ?? [];
  for (let h = 0; h < hash.length; h += 2) {
    if (hash[h] in characters) characters[hash[h] as CharacterId] = Number(hash[h + 1]);
  }
  const lastEventAt = (first[i++] as string | null) ?? null;
  const days = ((first[i++] as string[] | null) ?? []).sort().slice(-14);

  const dayCommands = days.flatMap((d) => VARIANTS.flatMap((v) => DAILY_EVENTS.map((e): Command => ["SCARD", dayKey(d, v, e)])));
  const dayResults = dayCommands.length ? await exec(dayCommands) : [];
  let j = 0;
  const daily: DailyPoint[] = days.map((day) => {
    const point: DailyPoint = { day, exposed: zero(VARIANTS), shared: zero(VARIANTS) };
    for (const v of VARIANTS) {
      point.exposed[v] = Number(dayResults[j++] ?? 0);
      point.shared[v] = Number(dayResults[j++] ?? 0);
    }
    return point;
  });

  return { byVariant, started, channels, daily, characters, lastEventAt, storage: USE_REDIS ? "redis" : "file" };
}

/**
 * Fixed-window rate limit per client so nobody can stuff the public results.
 * The IP is hashed before it is stored and the key expires after two minutes.
 */
const memoryHits = new Map<string, { count: number; window: number }>();

// 300/min: one visitor sends ~4 events, and a whole class on one Wi-Fi shares a single IP.
export async function allowRequest(ip: string, limitPerMinute = 300): Promise<boolean> {
  // The JSON file store is local dev only (and the simulator needs to post fast), so no limit there.
  if (!USE_REDIS) return true;
  const window = Math.floor(Date.now() / 60000);
  const id = createHash("sha256").update(`vice-check:${ip}`).digest("hex").slice(0, 24);
  try {
    const key = `vq:rl:${id}:${window}`;
    const [count] = await redis([["INCR", key], ["EXPIRE", key, 120]]);
    return Number(count) <= limitPerMinute;
  } catch {
    // Redis hiccup: fall back to a per-instance limit rather than dropping real events.
  }
  const entry = memoryHits.get(id);
  if (!entry || entry.window !== window) {
    memoryHits.set(id, { count: 1, window });
    return true;
  }
  entry.count += 1;
  return entry.count <= limitPerMinute;
}
