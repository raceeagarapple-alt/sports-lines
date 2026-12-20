export const APPS = ["PrizePicks", "Betr"] as const;
export type AppName = (typeof APPS)[number];

export const SPORTS = ["NFL", "NBA", "MLB", "Other"] as const;
export type Sport = (typeof SPORTS)[number];

export const STATUSES = ["Pending", "Won", "Lost", "Push"] as const;
export type Status = (typeof STATUSES)[number];

export const ENTRY_TYPES = ["Power", "Flex", "Dynamic"] as const;

export type AppFilter = "All" | AppName;
export type SportFilter = "All" | Sport;
export type RangeFilter = "month" | "all";

export interface Entry {
  id: string;
  app: AppName;
  sport: Sport;
  entryType: string;
  stake: number;
  multiplier: number;
  status: Status;
  date: string;
  notes: string;
  createdAt: string;
}

export interface Settings {
  monthlyBudget: number;
}

export interface LedgerData {
  entries: Entry[];
  settings: Settings;
}

export const STORAGE_KEY = "lines-ledger-v1";
export const DEFAULTS_KEY = "lines-entry-defaults-v1";
export const DEFAULT_BUDGET = 50;
