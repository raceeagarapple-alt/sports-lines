"use client";

import { formatRoi, formatWinRate, money, pnlTone, plural, signedMoney } from "@/lib/format";
import { recordLabel, type SliceStats } from "@/lib/stats";
import type { AppName, Sport } from "@/lib/types";
import { focusRing, numClass, Panel, toneClass } from "@/components/ui";

function Row({
  name,
  stats,
  active,
  onClick,
}: {
  name: string;
  stats: SliceStats;
  active: boolean;
  onClick: () => void;
}) {
  const settled = stats.wins + stats.losses + stats.pushes > 0;
  const tone = !settled ? "flat" : pnlTone(stats.profit);
  const detail =
    stats.count === 0
      ? "No plays"
      : settled
        ? `${recordLabel(stats)} · ${money(stats.staked)} staked · ${formatWinRate(stats.winRate)}`
        : `${stats.pending} pending · ${money(stats.staked)} staked`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-full items-baseline justify-between gap-3 border-l-2 py-2 pl-2 text-left transition-colors hover:bg-panel-2 ${focusRing} ${
        active ? "border-l-accent" : "border-l-transparent"
      }`}
    >
      <span className="min-w-0">
        <span className="block text-sm">{name}</span>
        <span className="block text-xs text-muted">{detail}</span>
      </span>
      <span className={`shrink-0 text-lg ${numClass} ${stats.count === 0 ? "text-muted" : toneClass(tone)}`}>
        {settled ? signedMoney(stats.profit) : "—"}
      </span>
    </button>
  );
}

export function SliceSummary({
  label,
  stats,
  onClear,
}: {
  label: string;
  stats: SliceStats;
  onClear: () => void;
}) {
  const netTone = pnlTone(stats.count === 0 ? null : stats.profit);
  return (
    <Panel className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Filtered</p>
        <p className="mt-1 text-sm">{label}</p>
        <p className="mt-1 text-xs text-muted">{plural(stats.count, "play")}</p>
      </div>
      <div className="text-right">
        <p className={`text-2xl leading-none ${numClass} ${toneClass(netTone)}`}>
          {stats.wins + stats.losses + stats.pushes === 0 ? "—" : signedMoney(stats.profit)}
        </p>
        <p className="mt-1 text-xs text-muted">
          {formatWinRate(stats.winRate)} win rate · {formatRoi(stats.roi)} ROI
        </p>
        <button type="button" onClick={onClear} className={`mt-2 text-sm text-accent ${focusRing}`}>
          Clear filters
        </button>
      </div>
    </Panel>
  );
}

export function Breakdowns({
  periodLabel,
  appRows,
  sportRows,
  activeApp,
  activeSport,
  onApp,
  onSport,
}: {
  periodLabel: string;
  appRows: { key: AppName; stats: SliceStats }[];
  sportRows: { key: Sport; stats: SliceStats }[];
  activeApp: string;
  activeSport: string;
  onApp: (app: AppName) => void;
  onSport: (sport: Sport) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Panel className="p-4">
        <h2 className="text-xl uppercase leading-none tracking-wide">By app</h2>
        <p className="mt-1 text-xs text-muted">{periodLabel}</p>
        <div className="mt-3">
          {appRows.map((row) => (
            <Row
              key={row.key}
              name={row.key}
              stats={row.stats}
              active={activeApp === row.key}
              onClick={() => onApp(row.key)}
            />
          ))}
        </div>
      </Panel>
      <Panel className="p-4">
        <h2 className="text-xl uppercase leading-none tracking-wide">By sport</h2>
        <p className="mt-1 text-xs text-muted">{periodLabel}</p>
        <div className="mt-3">
          {sportRows.map((row) => (
            <Row
              key={row.key}
              name={row.key}
              stats={row.stats}
              active={activeSport === row.key}
              onClick={() => onSport(row.key)}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}
