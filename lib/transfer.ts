import { sanitizeEntry } from "./entries";
import { roundCents } from "./format";
import type { Entry, LedgerData } from "./types";

export interface ImportSuccess {
  ok: true;
  entries: Entry[];
  skipped: number;
  monthlyBudget: number | null;
}

export interface ImportFailure {
  ok: false;
  error: string;
}

export type ImportResult = ImportSuccess | ImportFailure;

const CSV_HEADERS = ["id", "app", "sport", "entryType", "stake", "multiplier", "status", "date", "notes", "createdAt"];

function escapeCell(value: string): string {
  let safe = value;
  if (/^[=+\-@]/.test(safe)) safe = `'${safe}`;
  if (/[",\n]/.test(safe)) return `"${safe.replaceAll('"', '""')}"`;
  return safe;
}

export function toCSV(entries: Entry[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const entry of entries) {
    lines.push(
      [
        entry.id,
        entry.app,
        entry.sport,
        entry.entryType,
        String(entry.stake),
        String(entry.multiplier),
        entry.status,
        entry.date,
        entry.notes,
        entry.createdAt,
      ]
        .map((value) => escapeCell(value))
        .join(","),
    );
  }
  return lines.join("\n");
}

export function toJSON(data: LedgerData): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);
}

export function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const source = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (inQuotes) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') inQuotes = true;
    else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((current) => current.some((value) => value.trim() !== ""));
}

function headerKey(value: string): string {
  const key = value.trim().toLowerCase().replace(/[\s_-]/g, "");
  const aliases: Record<string, string> = {
    id: "id",
    app: "app",
    book: "app",
    sportsbook: "app",
    site: "app",
    sport: "sport",
    league: "sport",
    entrytype: "entryType",
    type: "entryType",
    playtype: "entryType",
    stake: "stake",
    amount: "stake",
    wager: "stake",
    risk: "stake",
    multiplier: "multiplier",
    mult: "multiplier",
    odds: "multiplier",
    status: "status",
    result: "status",
    date: "date",
    notes: "notes",
    note: "notes",
    pick: "notes",
    picks: "notes",
    description: "notes",
    createdat: "createdAt",
  };
  return aliases[key] ?? key;
}

function collect(list: unknown[], monthlyBudget: number | null): ImportResult {
  const seen = new Set<string>();
  const entries: Entry[] = [];
  let skipped = 0;

  for (const raw of list) {
    const entry = sanitizeEntry(raw, seen);
    if (!entry) {
      skipped += 1;
      continue;
    }
    seen.add(entry.id);
    entries.push(entry);
  }

  if (entries.length === 0) {
    return { ok: false, error: "Nothing in that file matched a play. Check the columns and try again." };
  }

  return { ok: true, entries, skipped, monthlyBudget };
}

function parseCsvImport(text: string): ImportResult {
  const rows = parseCsv(text);
  if (rows.length < 2) return { ok: false, error: "That CSV needs a header row and at least one play." };

  const headers = rows[0].map(headerKey);
  const required = ["app", "sport", "stake", "multiplier", "status", "date"];
  const missing = required.filter((key) => !headers.includes(key));
  if (missing.length > 0) {
    return {
      ok: false,
      error: "The CSV needs columns for app, sport, stake, multiplier, status, and date.",
    };
  }

  const records = rows.slice(1).map((row) => {
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      record[header] = row[index] ?? "";
    });
    return record;
  });

  return collect(records, null);
}

function budgetFrom(record: Record<string, unknown>): number | null {
  if (!record.settings || typeof record.settings !== "object") return null;
  const value = (record.settings as Record<string, unknown>).monthlyBudget;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1_000_000) return null;
  return roundCents(value);
}

function parseJsonImport(parsed: unknown): ImportResult {
  if (Array.isArray(parsed)) return collect(parsed, null);
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "That JSON file needs a list of plays." };
  }

  const record = parsed as Record<string, unknown>;
  const entries = Array.isArray(record.entries) ? record.entries : null;
  if (!entries) return { ok: false, error: "That JSON file needs a list of plays." };
  return collect(entries, budgetFrom(record));
}

export function parseImport(text: string): ImportResult {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  if (!trimmed) return { ok: false, error: "That file is empty." };
  if (trimmed.length > 2_000_000) return { ok: false, error: "That file is too big to import here." };

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      return parseJsonImport(JSON.parse(trimmed));
    } catch {
      return { ok: false, error: "That JSON file could not be read." };
    }
  }

  return parseCsvImport(trimmed);
}
