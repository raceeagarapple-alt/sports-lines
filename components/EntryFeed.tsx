"use client";

import { useState } from "react";
import { groupEntries } from "@/lib/entries";
import { formatGroupDate, formatMultiplier, money, pnlTone, roundCents, signedMoney } from "@/lib/format";
import { profitOf } from "@/lib/stats";
import type { Entry, Status } from "@/lib/types";
import { AppBadge, focusRing, numClass, toneClass } from "@/components/ui";

function moneyLine(entry: Entry): string {
  const stake = money(entry.stake);
  if (entry.status === "Push") return `${stake} stake returned`;
  if (entry.status === "Lost") return `${stake} stake · paid ${money(0)}`;
  const pays = money(roundCents(entry.stake * entry.multiplier));
  if (entry.status === "Pending") return `${stake} stake · pays ${pays} if it hits`;
  return `${stake} stake · paid ${pays}`;
}

function ResultButton({
  label,
  active,
  tone,
  onClick,
}: {
  label: string;
  active: boolean;
  tone: "win" | "loss" | "push";
  onClick: () => void;
}) {
  const activeClass =
    tone === "win"
      ? "bg-win text-[#062116]"
      : tone === "loss"
        ? "bg-loss text-[#2A060A]"
        : "bg-[#D5DDE4] text-[#14181C]";
  const idleClass =
    tone === "win" ? "border border-line text-win" : tone === "loss" ? "border border-line text-loss" : "border border-line text-muted";

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`Mark as ${label.toLowerCase()}`}
      onClick={onClick}
      className={`h-11 text-sm font-semibold transition-colors ${focusRing} ${active ? activeClass : idleClass}`}
    >
      {label}
    </button>
  );
}

function EntryCard({
  entry,
  onStatus,
  onEdit,
  onDelete,
  onStory,
}: {
  entry: Entry;
  onStatus: (id: string, status: Status) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onStory: (entry: Entry) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const profit = profitOf(entry);
  const tone = pnlTone(profit);

  return (
    <article className="border border-line bg-panel p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <AppBadge app={entry.app} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              {entry.sport} · {entry.entryType}
            </span>
          </div>
          <p className={`mt-2 text-[15px] leading-snug break-words ${entry.notes ? "text-foreground" : "text-muted"}`}>
            {entry.notes || "No notes"}
          </p>
          <p className="mt-2 text-sm text-muted">{moneyLine(entry)}</p>
        </div>
        <div className="shrink-0 text-right">
          {entry.status === "Pending" ? (
            <>
              <p className={`text-3xl leading-none text-foreground ${numClass}`}>{formatMultiplier(entry.multiplier)}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-pending">Pending</p>
            </>
          ) : (
            <>
              <p className={`text-3xl leading-none ${numClass} ${toneClass(tone)}`}>{signedMoney(profit ?? 0)}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {formatMultiplier(entry.multiplier)}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <ResultButton label="Won" tone="win" active={entry.status === "Won"} onClick={() => onStatus(entry.id, "Won")} />
        <ResultButton label="Lost" tone="loss" active={entry.status === "Lost"} onClick={() => onStatus(entry.id, "Lost")} />
        <ResultButton label="Push" tone="push" active={entry.status === "Push"} onClick={() => onStatus(entry.id, "Push")} />
      </div>

      {confirming ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm">Delete this play?</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onDelete(entry.id)}
              className={`h-10 px-3 text-sm font-semibold text-loss ${focusRing}`}
            >
              Delete
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={`h-10 px-3 text-sm text-muted ${focusRing}`}>
              Keep
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStory(entry)}
            className={`h-10 border border-accent px-3 text-sm font-semibold text-accent ${focusRing}`}
          >
            Story
          </button>
          <button type="button" onClick={() => onEdit(entry)} className={`h-10 border border-line px-3 text-sm ${focusRing}`}>
            Edit
          </button>
          {entry.status !== "Pending" ? (
            <button
              type="button"
              onClick={() => onStatus(entry.id, "Pending")}
              className={`h-10 px-3 text-sm text-muted ${focusRing}`}
            >
              Mark pending
            </button>
          ) : null}
          <button type="button" onClick={() => setConfirming(true)} className={`h-10 px-3 text-sm text-muted ${focusRing}`}>
            Delete
          </button>
        </div>
      )}
    </article>
  );
}

export function EntryFeed({
  entries,
  emptyMessage,
  onStatus,
  onEdit,
  onDelete,
  onStory,
}: {
  entries: Entry[];
  emptyMessage: string;
  onStatus: (id: string, status: Status) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
  onStory: (entry: Entry) => void;
}) {
  const groups = groupEntries(entries);

  return (
    <section>
      <h2 className="text-xl uppercase leading-none tracking-wide">Plays</h2>
      {groups.length === 0 ? (
        <p className="mt-3 border border-line bg-panel px-4 py-6 text-sm text-muted">{emptyMessage}</p>
      ) : (
        <div className="mt-3 space-y-5">
          {groups.map((group) => (
            <div key={group.date}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                {formatGroupDate(group.date)}
              </p>
              <div className="space-y-3">
                {group.entries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onStatus={onStatus}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStory={onStory}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
