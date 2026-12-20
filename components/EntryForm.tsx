"use client";

import { useState, type FormEvent } from "react";
import { createId } from "@/lib/entries";
import { isIsoDate, money, parseMoney, parseMultiplier, roundCents, signedMoney, todayISO } from "@/lib/format";
import { loadEntryDefaults } from "@/lib/storage";
import { APPS, ENTRY_TYPES, SPORTS, type Entry, type Status } from "@/lib/types";
import { Chip, fieldClass, focusRing, labelClass } from "@/components/ui";

interface Draft {
  app: Entry["app"];
  sport: Entry["sport"];
  entryType: string;
  stake: string;
  multiplier: string;
  status: Status;
  date: string;
  notes: string;
}

function initialDraft(editing: Entry | null): Draft {
  if (editing) {
    return {
      app: editing.app,
      sport: editing.sport,
      entryType: editing.entryType,
      stake: String(editing.stake),
      multiplier: String(editing.multiplier),
      status: editing.status,
      date: editing.date,
      notes: editing.notes,
    };
  }

  const saved = loadEntryDefaults();
  return {
    ...saved,
    stake: "",
    multiplier: "",
    status: "Pending",
    date: todayISO(),
    notes: "",
  };
}

export function EntryForm({
  editing,
  showHeading,
  onSave,
  onCancelEdit,
}: {
  editing: Entry | null;
  showHeading: boolean;
  onSave: (entry: Entry) => void;
  onCancelEdit: () => void;
}) {
  const [draft, setDraft] = useState(() => initialDraft(editing));
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const stake = parseMoney(draft.stake);
    const multiplier = parseMultiplier(draft.multiplier);
    const entryType = draft.entryType.trim();

    if (!stake) {
      setError("Enter a stake greater than $0.");
      return;
    }
    if (!multiplier) {
      setError("Enter a payout multiplier greater than 0, like 6.");
      return;
    }
    if (!entryType) {
      setError("Add an entry type, like Power or Flex.");
      return;
    }
    if (!isIsoDate(draft.date)) {
      setError("Pick a valid date.");
      return;
    }

    onSave({
      id: editing?.id ?? createId(),
      createdAt: editing?.createdAt ?? new Date().toISOString(),
      app: draft.app,
      sport: draft.sport,
      entryType: entryType.slice(0, 40),
      stake,
      multiplier,
      status: draft.status,
      date: draft.date,
      notes: draft.notes.trim().slice(0, 1000),
    });
  }

  const stakeValue = parseMoney(draft.stake);
  const multiplierValue = parseMultiplier(draft.multiplier);
  const preview =
    stakeValue && multiplierValue
      ? `If this hits: ${signedMoney(roundCents(stakeValue * (multiplierValue - 1)))} profit, ${money(roundCents(stakeValue * multiplierValue))} back.`
      : null;

  return (
    <form autoComplete="off" onSubmit={handleSubmit} className="border border-line bg-panel">
      <div className="space-y-4 p-4">
        {showHeading ? (
          <h2 className="text-2xl uppercase leading-none tracking-wide">
            {editing ? "Edit play" : "Log a play"}
          </h2>
        ) : null}

        <fieldset>
          <legend className={labelClass}>App</legend>
          <div className="flex flex-wrap gap-2">
            {APPS.map((app) => (
              <Chip key={app} size="md" active={draft.app === app} onClick={() => update("app", app)}>
                {app}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className={labelClass}>Sport</legend>
          <div className="flex flex-wrap gap-2">
            {SPORTS.map((sport) => (
              <Chip key={sport} size="md" active={draft.sport === sport} onClick={() => update("sport", sport)}>
                {sport}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div>
          <label className={labelClass} htmlFor="entry-type">
            Entry type
          </label>
          <div className="mb-2 flex flex-wrap gap-2">
            {ENTRY_TYPES.map((type) => (
              <Chip key={type} size="md" active={draft.entryType === type} onClick={() => update("entryType", type)}>
                {type}
              </Chip>
            ))}
          </div>
          <input
            id="entry-type"
            value={draft.entryType}
            onChange={(event) => update("entryType", event.target.value)}
            maxLength={40}
            autoComplete="off"
            className={`${fieldClass} h-11`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass} htmlFor="stake">
              Stake
            </label>
            <input
              id="stake"
              inputMode="decimal"
              value={draft.stake}
              onChange={(event) => update("stake", event.target.value)}
              placeholder="10"
              autoComplete="off"
              className={`${fieldClass} h-11`}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="multiplier">
              Multiplier
            </label>
            <input
              id="multiplier"
              inputMode="decimal"
              value={draft.multiplier}
              onChange={(event) => update("multiplier", event.target.value)}
              placeholder="6"
              autoComplete="off"
              className={`${fieldClass} h-11`}
            />
          </div>
        </div>

        {preview ? <p className="text-sm text-muted">{preview}</p> : null}

        <fieldset>
          <legend className={labelClass}>Status</legend>
          <div className="flex flex-wrap gap-2">
            {(["Pending", "Won", "Lost", "Push"] as const).map((status) => (
              <Chip
                key={status}
                size="md"
                active={draft.status === status}
                onClick={() => update("status", status)}
              >
                {status}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div>
          <label className={labelClass} htmlFor="play-date">
            Date
          </label>
          <input
            id="play-date"
            type="date"
            value={draft.date}
            onChange={(event) => update("date", event.target.value)}
            className={`${fieldClass} h-11`}
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="notes">
            Notes
          </label>
          <textarea
            id="notes"
            value={draft.notes}
            onChange={(event) => update("notes", event.target.value)}
            maxLength={1000}
            autoComplete="off"
            placeholder="Mahomes over 1.5 TDs · Kelce anytime"
            className={`${fieldClass} min-h-24 py-2`}
          />
        </div>
      </div>

      <div className="sticky bottom-0 space-y-2 border-t border-line bg-panel p-4">
        {error ? <p className="text-sm text-loss">{error}</p> : null}
        <button
          type="submit"
          className={`h-12 w-full bg-accent text-sm font-semibold text-[#14180c] ${focusRing}`}
        >
          {editing ? "Save changes" : "Log a play"}
        </button>
        {editing ? (
          <button type="button" onClick={onCancelEdit} className={`h-10 w-full text-sm text-muted ${focusRing}`}>
            Cancel edit
          </button>
        ) : null}
      </div>
    </form>
  );
}
