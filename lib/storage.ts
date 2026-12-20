import { sanitizeEntry } from "./entries";
import { roundCents } from "./format";
import {
  DEFAULT_BUDGET,
  DEFAULTS_KEY,
  SPORTS,
  STORAGE_KEY,
  type AppName,
  type Entry,
  type LedgerData,
  type Sport,
} from "./types";

export interface BootResult {
  data: LedgerData;
  notice: string | null;
}

export interface EntryDefaults {
  app: AppName;
  sport: Sport;
  entryType: string;
}

const EMPTY_DEFAULTS: EntryDefaults = {
  app: "PrizePicks",
  sport: "NFL",
  entryType: "Power",
};

export function emptyLedger(): LedgerData {
  return { entries: [], settings: { monthlyBudget: DEFAULT_BUDGET } };
}

export function normalizeLedger(parsed: unknown): LedgerData {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Ledger file is not an object.");
  }

  const record = parsed as Record<string, unknown>;
  const rawEntries = Array.isArray(record.entries) ? record.entries : [];
  const seen = new Set<string>();
  const entries: Entry[] = [];

  for (const raw of rawEntries) {
    const entry = sanitizeEntry(raw, seen);
    if (!entry) continue;
    seen.add(entry.id);
    entries.push(entry);
  }

  let monthlyBudget = DEFAULT_BUDGET;
  if (record.settings && typeof record.settings === "object") {
    const value = (record.settings as Record<string, unknown>).monthlyBudget;
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000) {
      monthlyBudget = roundCents(value);
    }
  }

  return { entries, settings: { monthlyBudget } };
}

export function loadLedger(): BootResult {
  if (typeof window === "undefined") return { data: emptyLedger(), notice: null };

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { data: emptyLedger(), notice: null };

  try {
    return { data: normalizeLedger(JSON.parse(raw)), notice: null };
  } catch {
    try {
      localStorage.setItem(`${STORAGE_KEY}-corrupt`, raw);
    } catch {
      // Keep going even if the backup copy cannot be written.
    }
    return {
      data: emptyLedger(),
      notice: "Saved plays couldn't be read. A backup copy is still on this device, and the ledger was reset.",
    };
  }
}

export function saveLedger(data: LedgerData): boolean {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, entries: data.entries, settings: data.settings }),
    );
    return true;
  } catch {
    return false;
  }
}

export function loadEntryDefaults(): EntryDefaults {
  if (typeof window === "undefined") return EMPTY_DEFAULTS;
  try {
    const raw = localStorage.getItem(DEFAULTS_KEY);
    if (!raw) return EMPTY_DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<EntryDefaults>;
    const app = parsed.app === "Betr" || parsed.app === "PrizePicks" ? parsed.app : EMPTY_DEFAULTS.app;
    const sport = SPORTS.includes(parsed.sport as Sport) ? (parsed.sport as Sport) : EMPTY_DEFAULTS.sport;
    const entryType =
      typeof parsed.entryType === "string" && parsed.entryType.trim()
        ? parsed.entryType.trim().slice(0, 40)
        : EMPTY_DEFAULTS.entryType;
    return { app, sport, entryType };
  } catch {
    return EMPTY_DEFAULTS;
  }
}

export function saveEntryDefaults(defaults: EntryDefaults): void {
  try {
    localStorage.setItem(DEFAULTS_KEY, JSON.stringify(defaults));
  } catch {
    // The play itself is still stored with the ledger.
  }
}
