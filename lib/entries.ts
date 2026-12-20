import { isIsoDate, roundCents } from "./format";
import { APPS, SPORTS, type AppName, type Entry, type Sport, type Status } from "./types";

export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `play-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  const lowered = new Map(Object.entries(record).map(([key, value]) => [key.toLowerCase().replace(/[\s_-]/g, ""), value]));
  for (const key of keys) {
    const value = lowered.get(key.toLowerCase().replace(/[\s_-]/g, ""));
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

export function normalizeApp(value: unknown): AppName | null {
  const text = asString(value).toLowerCase().replace(/[\s_-]/g, "");
  if (text === "prizepicks" || text === "prizepick" || text === "pp") return "PrizePicks";
  if (text === "betr") return "Betr";
  return null;
}

export function normalizeSport(value: unknown): Sport | null {
  const text = asString(value).toLowerCase().replace(/[\s_-]/g, "");
  if (text === "nfl" || text === "football") return "NFL";
  if (text === "nba" || text === "basketball") return "NBA";
  if (text === "mlb" || text === "baseball") return "MLB";
  if (!text) return null;
  if (text === "other" || text === "misc") return "Other";
  if ((SPORTS as readonly string[]).includes(asString(value))) return asString(value) as Sport;
  return "Other";
}

export function normalizeStatus(value: unknown): Status | null {
  const text = asString(value).toLowerCase();
  if (text === "pending" || text === "open" || text === "live") return "Pending";
  if (text === "won" || text === "win" || text === "winner" || text === "hit") return "Won";
  if (text === "lost" || text === "loss" || text === "lose" || text === "miss") return "Lost";
  if (text === "push" || text === "tie" || text === "tied" || text === "void" || text === "refund") return "Push";
  return null;
}

function normalizeAmount(value: unknown, max: number): number | null {
  const amount = typeof value === "number" ? value : Number(asString(value).replace(/[$,x×]/gi, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > max) return null;
  return roundCents(amount);
}

export function sanitizeEntry(raw: unknown, seen: Set<string>): Entry | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const app = normalizeApp(pick(record, ["app", "book", "site"]));
  const sport = normalizeSport(pick(record, ["sport", "league"]));
  const status = normalizeStatus(pick(record, ["status", "result"]));
  const stake = normalizeAmount(pick(record, ["stake", "amount", "wager", "risk"]), 1_000_000);
  const multiplier = normalizeAmount(pick(record, ["multiplier", "mult", "odds"]), 10_000);
  const date = asString(pick(record, ["date"]));
  if (!app || !sport || !status || !stake || !multiplier || !isIsoDate(date)) return null;

  const entryType = asString(pick(record, ["entryType", "type", "playType"])).slice(0, 40) || "Power";
  const notes = asString(pick(record, ["notes", "note", "pick", "picks", "description"])).slice(0, 1000);
  let id = asString(pick(record, ["id"]));
  if (!id || seen.has(id)) id = createId();

  const createdRaw = asString(pick(record, ["createdAt", "created"]));
  const createdAt = Number.isNaN(Date.parse(createdRaw)) ? `${date}T12:00:00.000Z` : createdRaw;

  if (!(APPS as readonly string[]).includes(app)) return null;

  return { id, app, sport, entryType, stake, multiplier, status, date, notes, createdAt };
}

export function sortEntries(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
}

export function groupEntries(entries: Entry[]): { date: string; entries: Entry[] }[] {
  const groups: { date: string; entries: Entry[] }[] = [];
  for (const entry of sortEntries(entries)) {
    const last = groups[groups.length - 1];
    if (!last || last.date !== entry.date) groups.push({ date: entry.date, entries: [entry] });
    else last.entries.push(entry);
  }
  return groups;
}
