import { roundCents } from "./format";
import type { Entry } from "./types";

export interface SliceStats {
  count: number;
  pending: number;
  wins: number;
  losses: number;
  pushes: number;
  staked: number;
  pendingStake: number;
  settledStake: number;
  profit: number;
  winRate: number | null;
  roi: number | null;
}

export function profitOf(entry: Entry): number | null {
  if (entry.status === "Pending") return null;
  if (entry.status === "Lost") return roundCents(-entry.stake);
  if (entry.status === "Push") return 0;
  return roundCents(entry.stake * (entry.multiplier - 1));
}

export function payoutOf(entry: Entry): number {
  if (entry.status === "Lost") return 0;
  if (entry.status === "Push") return roundCents(entry.stake);
  return roundCents(entry.stake * entry.multiplier);
}

export function emptyStats(): SliceStats {
  return {
    count: 0,
    pending: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    staked: 0,
    pendingStake: 0,
    settledStake: 0,
    profit: 0,
    winRate: null,
    roi: null,
  };
}

export function summarize(entries: Entry[]): SliceStats {
  const stats = emptyStats();

  for (const entry of entries) {
    stats.count += 1;
    if (entry.status === "Pending") {
      stats.pending += 1;
      stats.pendingStake = roundCents(stats.pendingStake + entry.stake);
      stats.staked = roundCents(stats.staked + entry.stake);
    } else if (entry.status === "Won") {
      stats.wins += 1;
      stats.staked = roundCents(stats.staked + entry.stake);
      stats.settledStake = roundCents(stats.settledStake + entry.stake);
    } else if (entry.status === "Lost") {
      stats.losses += 1;
      stats.staked = roundCents(stats.staked + entry.stake);
      stats.settledStake = roundCents(stats.settledStake + entry.stake);
    } else {
      stats.pushes += 1;
    }

    const profit = profitOf(entry);
    if (profit !== null) stats.profit = roundCents(stats.profit + profit);
  }

  const decided = stats.wins + stats.losses;
  stats.winRate = decided === 0 ? null : stats.wins / decided;
  stats.roi = stats.settledStake === 0 ? null : stats.profit / stats.settledStake;
  return stats;
}

export function hasSettled(stats: SliceStats): boolean {
  return stats.wins + stats.losses + stats.pushes > 0;
}

export function recordLabel(stats: SliceStats): string {
  if (stats.wins + stats.losses + stats.pushes === 0) return "No settled plays";
  const pushes = stats.pushes > 0 ? `-${stats.pushes}` : "";
  return `${stats.wins}-${stats.losses}${pushes}`;
}
