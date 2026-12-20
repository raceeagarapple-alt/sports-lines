"use client";

import { formatRoi, formatWinRate, money, monthLabel, pnlTone, signedMoney } from "@/lib/format";
import { hasSettled, recordLabel, type SliceStats } from "@/lib/stats";
import { focusRing, numClass, Panel, toneClass } from "@/components/ui";

function Stat({
  label,
  value,
  hint,
  tone = "flat",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "win" | "loss" | "flat";
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      <p className={`mt-1 truncate text-3xl leading-none ${numClass} ${tone === "flat" ? "text-foreground" : toneClass(tone)}`}>
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

export function BudgetHero({
  month,
  currentMonth,
  budget,
  stats,
  onShift,
  onToday,
}: {
  month: string;
  currentMonth: string;
  budget: number;
  stats: SliceStats;
  onShift: (delta: number) => void;
  onToday: () => void;
}) {
  const remaining = Math.round((budget - stats.staked) * 100) / 100;
  const over = remaining < 0;
  const raw = budget > 0 ? stats.staked / budget : stats.staked > 0 ? 1 : 0;
  const ratio = stats.staked > 0 ? Math.min(1, Math.max(raw, 0.03)) : 0;
  const leftTone = over ? "text-loss" : remaining <= budget * 0.2 && budget > 0 ? "text-pending" : "text-foreground";
  const netTone = hasSettled(stats) ? pnlTone(stats.profit) : "flat";
  const roiTone = stats.roi === null ? "flat" : pnlTone(stats.roi);

  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => onShift(-1)}
            className={`flex h-11 w-11 items-center justify-center text-lg text-muted hover:text-foreground ${focusRing}`}
          >
            ←
          </button>
          <p className="min-w-[9.5rem] text-center text-sm font-medium">{monthLabel(month)}</p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => onShift(1)}
            className={`flex h-11 w-11 items-center justify-center text-lg text-muted hover:text-foreground ${focusRing}`}
          >
            →
          </button>
        </div>
        <p className="text-xs uppercase tracking-[0.14em] text-muted">
          {stats.count} {stats.count === 1 ? "play" : "plays"}
        </p>
      </div>

      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
        {over ? "Over budget" : "Left this month"}
      </p>
      <p className={`mt-1 text-6xl leading-none sm:text-7xl ${numClass} ${leftTone}`}>
        {over ? signedMoney(remaining) : money(remaining)}
      </p>
      <p className="mt-2 text-sm text-muted">of {money(budget)} budget · all apps, all sports</p>

      <div
        className="mt-4 h-1 overflow-hidden bg-line"
        role="meter"
        aria-label="Monthly budget used"
        aria-valuemin={0}
        aria-valuemax={Math.max(budget, 0)}
        aria-valuenow={Math.max(0, Math.min(stats.staked, budget))}
      >
        <div
          className={`h-full w-full origin-left motion-reduce:transition-none transition-transform duration-300 ${over ? "bg-loss" : "bg-accent"}`}
          style={{ transform: `scaleX(${ratio})` }}
        />
      </div>

      <p className={`mt-3 text-xs ${over ? "text-loss" : "text-muted"}`}>
        {over
          ? `You're ${money(Math.abs(remaining))} over the ${money(budget)} budget.`
          : "Stakes count as spent. A push returns the stake, so it does not."}
        {stats.pendingStake > 0 ? ` ${money(stats.pendingStake)} still pending.` : ""}
      </p>

      {month !== currentMonth ? (
        <button
          type="button"
          onClick={onToday}
          className={`mt-3 text-sm text-accent ${focusRing}`}
        >
          Back to this month
        </button>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-line pt-4 sm:grid-cols-4">
        <Stat label="Spent" value={money(stats.staked)} />
        <Stat
          label="Net"
          value={hasSettled(stats) ? signedMoney(stats.profit) : "—"}
          tone={netTone}
        />
        <Stat label="Win rate" value={formatWinRate(stats.winRate)} hint={recordLabel(stats)} />
        <Stat label="ROI" value={formatRoi(stats.roi)} tone={roiTone} />
      </div>
    </Panel>
  );
}
