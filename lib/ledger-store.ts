import { emptyLedger, loadLedger, saveLedger } from "./storage";
import type { LedgerData } from "./types";

export interface LedgerStore {
  ready: boolean;
  ledger: LedgerData;
  saveFailed: boolean;
  notice: string | null;
}

const listeners = new Set<() => void>();

const serverSnapshot: LedgerStore = {
  ready: false,
  ledger: emptyLedger(),
  saveFailed: false,
  notice: null,
};

let clientSnapshot: LedgerStore | null = null;

function emit(): void {
  listeners.forEach((listener) => listener());
}

function readClient(): LedgerStore {
  if (clientSnapshot) return clientSnapshot;
  const boot = loadLedger();
  clientSnapshot = {
    ready: true,
    ledger: boot.data,
    saveFailed: !saveLedger(boot.data),
    notice: boot.notice,
  };
  return clientSnapshot;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): LedgerStore {
  return readClient();
}

export function getServerSnapshot(): LedgerStore {
  return serverSnapshot;
}

export function updateLedger(recipe: (current: LedgerData) => LedgerData): void {
  const current = readClient();
  const ledger = recipe(current.ledger);
  clientSnapshot = {
    ready: true,
    ledger,
    saveFailed: !saveLedger(ledger),
    notice: current.notice,
  };
  emit();
}

export function dismissBootNotice(): void {
  const current = readClient();
  clientSnapshot = { ...current, notice: null };
  emit();
}
