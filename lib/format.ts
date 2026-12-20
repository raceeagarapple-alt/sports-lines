export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function money(value: number): string {
  const amount = roundCents(value);
  const hasCents = Math.abs(amount - Math.trunc(amount)) >= 0.01;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

export function signedMoney(value: number): string {
  const amount = roundCents(value);
  if (amount > 0) return `+${money(amount)}`;
  if (amount < 0) return `−${money(Math.abs(amount))}`;
  return money(0);
}

export function formatMultiplier(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}×`;
}

export function formatWinRate(rate: number | null): string {
  if (rate === null) return "—";
  return `${Math.round(rate * 100)}%`;
}

export function formatRoi(roi: number | null): string {
  if (roi === null) return "—";
  const rounded = Math.round(roi * 1000) / 10;
  if (Math.abs(rounded) < 0.05) return "0%";
  const text = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
  return rounded > 0 ? `+${text}%` : `${text}%`;
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export function todayISO(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKey(date = new Date()): string {
  return todayISO(date).slice(0, 7);
}

export function shiftMonth(key: string, delta: number): string {
  const [year, month] = key.split("-").map(Number);
  return monthKey(new Date(year, month - 1 + delta, 1));
}

export function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatGroupDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatStoryDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day)
    .toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    .toUpperCase();
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function parseMoney(value: string): number | null {
  const amount = Number(value.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return null;
  return roundCents(amount);
}

export function parseMultiplier(value: string): number | null {
  const amount = Number(value.replace(/[x×\s]/gi, ""));
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000) return null;
  return Math.round(amount * 100) / 100;
}

export function parseBudget(value: string): number | null {
  const amount = Number(value.replace(/[$,\s]/g, ""));
  if (!Number.isFinite(amount) || amount < 0 || amount > 1_000_000) return null;
  return roundCents(amount);
}

export function pnlTone(value: number | null): "win" | "loss" | "flat" {
  if (value === null || value === 0) return "flat";
  return value > 0 ? "win" : "loss";
}
