"use client";

import { useEffect, useState } from "react";
import { parseBudget } from "@/lib/format";
import { parseImport, type ImportSuccess } from "@/lib/transfer";
import { focusRing, labelClass, Sheet } from "@/components/ui";

export function SettingsSheet({
  budget,
  playCount,
  onBudget,
  onExportJson,
  onExportCsv,
  onImport,
  onErase,
  onClose,
}: {
  budget: number;
  playCount: number;
  onBudget: (budget: number) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImport: (result: ImportSuccess) => void;
  onErase: () => void;
  onClose: () => void;
}) {
  const [budgetText, setBudgetText] = useState(String(budget));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ImportSuccess | null>(null);
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(id);
  }, [armed]);

  function commitBudget(value: string) {
    const next = parseBudget(value);
    if (next === null) {
      setBudgetText(String(budget));
      return;
    }
    setBudgetText(String(next));
    onBudget(next);
  }

  async function onFile(file: File) {
    setError(null);
    setPending(null);
    let text = "";
    try {
      text = await file.text();
    } catch {
      setError("That file couldn't be read.");
      return;
    }
    const result = parseImport(text);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (playCount > 0) {
      setPending(result);
      return;
    }
    onImport(result);
  }

  return (
    <Sheet title="Settings" onClose={onClose}>
      <label className={labelClass} htmlFor="budget">
        Monthly budget
      </label>
      <input
        id="budget"
        inputMode="decimal"
        value={budgetText}
        onChange={(event) => {
          setBudgetText(event.target.value);
          const next = parseBudget(event.target.value);
          if (next !== null) onBudget(next);
        }}
        onBlur={() => commitBudget(budgetText)}
        className="h-11 w-full border border-line bg-background px-3 text-base outline-none focus:border-accent"
      />
      <p className="mt-2 text-sm text-muted">How much you plan to stake each month. Starts at $50.</p>

      <div className="mt-6 space-y-2 text-sm text-muted">
        <p>Spent is the stakes you placed. A push pays the stake back, so it is not counted.</p>
        <p>Net skips pending plays. Profit on a win is the payout minus the stake.</p>
        <p>Win rate is wins divided by wins and losses. ROI is net divided by those stakes.</p>
      </div>

      <div className="mt-6 grid gap-2">
        <button type="button" onClick={onExportJson} className={`h-11 border border-line text-sm ${focusRing}`}>
          Export JSON
        </button>
        <button type="button" onClick={onExportCsv} className={`h-11 border border-line text-sm ${focusRing}`}>
          Export CSV
        </button>
        <label className={`flex h-11 cursor-pointer items-center justify-center border border-line text-sm focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${focusRing}`}>
          Import a file
          <input
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void onFile(file);
            }}
          />
        </label>
      </div>
      <p className="mt-2 text-sm text-muted">
        {playCount} {playCount === 1 ? "play is" : "plays are"} saved on this device. Importing replaces them.
      </p>

      {pending ? (
        <div className="mt-4 border border-line p-3">
          <p className="text-sm">
            Replace {playCount} saved {playCount === 1 ? "play" : "plays"} with {pending.entries.length} from this
            file?
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onImport(pending)}
              className={`h-11 flex-1 bg-accent text-sm font-semibold text-[#14180c] ${focusRing}`}
            >
              Replace plays
            </button>
            <button type="button" onClick={() => setPending(null)} className={`h-11 flex-1 border border-line text-sm ${focusRing}`}>
              Keep mine
            </button>
          </div>
        </div>
      ) : null}

      {error ? <p className="mt-3 text-sm text-loss">{error}</p> : null}

      <button
        type="button"
        onClick={() => {
          if (!armed) {
            setArmed(true);
            return;
          }
          onErase();
        }}
        className={`mt-6 h-11 w-full text-sm ${armed ? "bg-loss text-[#2A060A] font-semibold" : "text-loss"} ${focusRing}`}
      >
        {armed ? "Tap again to erase all plays" : "Erase all plays"}
      </button>
    </Sheet>
  );
}
