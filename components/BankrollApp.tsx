"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { BudgetHero } from "@/components/BudgetHero";
import { Breakdowns, SliceSummary } from "@/components/Breakdowns";
import { EntryFeed } from "@/components/EntryFeed";
import { EntryForm } from "@/components/EntryForm";
import { FilterBar } from "@/components/FilterBar";
import { SettingsSheet } from "@/components/SettingsSheet";
import { StoryModal } from "@/components/StoryModal";
import { TrackerSkeleton } from "@/components/TrackerSkeleton";
import { focusRing, Sheet } from "@/components/ui";
import { money, monthKey, monthLabel, plural, shiftMonth, todayISO } from "@/lib/format";
import { summarize } from "@/lib/stats";
import { dismissBootNotice, getServerSnapshot, getSnapshot, subscribe, updateLedger } from "@/lib/ledger-store";
import { saveEntryDefaults } from "@/lib/storage";
import { downloadText, toCSV, toJSON, type ImportSuccess } from "@/lib/transfer";
import {
  APPS,
  SPORTS,
  type AppFilter,
  type AppName,
  type Entry,
  type LedgerData,
  type RangeFilter,
  type Sport,
  type SportFilter,
  type Status,
} from "@/lib/types";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 1024px)").matches);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

function Tracker({
  ledger,
  saveFailed,
  bootNotice,
}: {
  ledger: LedgerData;
  saveFailed: boolean;
  bootNotice: string | null;
}) {
  const [month, setMonth] = useState(() => monthKey());
  const [currentMonth] = useState(() => monthKey());
  const [range, setRange] = useState<RangeFilter>("month");
  const [appFilter, setAppFilter] = useState<AppFilter>("All");
  const [sportFilter, setSportFilter] = useState<SportFilter>("All");
  const [editing, setEditing] = useState<Entry | null>(null);
  const [formNonce, setFormNonce] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [story, setStory] = useState<Entry | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isDesktop = useIsDesktop();

  const flash = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 2800);
  }, []);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const closeStory = useCallback(() => setStory(null), []);
  const cancelForm = useCallback(() => {
    setFormOpen(false);
    setEditing(null);
    setFormNonce((nonce) => nonce + 1);
  }, []);

  const modalOpen = settingsOpen || story !== null || (!isDesktop && formOpen);

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen]);

  const entries = ledger.entries;
  const monthEntries = useMemo(
    () => entries.filter((entry) => entry.date.slice(0, 7) === month),
    [entries, month],
  );
  const budgetStats = useMemo(() => summarize(monthEntries), [monthEntries]);
  const periodEntries = range === "all" ? entries : monthEntries;
  const sportScoped = useMemo(
    () => periodEntries.filter((entry) => sportFilter === "All" || entry.sport === sportFilter),
    [periodEntries, sportFilter],
  );
  const appScoped = useMemo(
    () => periodEntries.filter((entry) => appFilter === "All" || entry.app === appFilter),
    [periodEntries, appFilter],
  );
  const combined = useMemo(
    () =>
      periodEntries.filter(
        (entry) =>
          (appFilter === "All" || entry.app === appFilter) &&
          (sportFilter === "All" || entry.sport === sportFilter),
      ),
    [periodEntries, appFilter, sportFilter],
  );
  const combinedStats = useMemo(() => summarize(combined), [combined]);
  const filtered = appFilter !== "All" || sportFilter !== "All" || range === "all";
  const periodName = range === "all" ? "All time" : monthLabel(month);

  function handleSave(entry: Entry) {
    const wasEdit = editing?.id === entry.id;
    updateLedger((current) => {
      const exists = current.entries.some((item) => item.id === entry.id);
      const nextEntries = exists
        ? current.entries.map((item) => (item.id === entry.id ? entry : item))
        : [entry, ...current.entries];
      return { ...current, entries: nextEntries };
    });
    if (!wasEdit) saveEntryDefaults({ app: entry.app, sport: entry.sport, entryType: entry.entryType });
    setEditing(null);
    setFormNonce((nonce) => nonce + 1);
    setFormOpen(false);
    flash(wasEdit ? "Play updated." : "Play logged.");
  }

  function setStatus(id: string, status: Status) {
    updateLedger((current) => ({
      ...current,
      entries: current.entries.map((entry) => (entry.id === id ? { ...entry, status } : entry)),
    }));
  }

  function remove(id: string) {
    updateLedger((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.id !== id),
    }));
    setEditing((current) => (current?.id === id ? null : current));
    flash("Play deleted.");
  }

  function edit(entry: Entry) {
    setEditing(entry);
    setFormOpen(true);
    setFormNonce((nonce) => nonce + 1);
  }

  function applyImport(result: ImportSuccess) {
    updateLedger((current) => ({
      entries: result.entries,
      settings: { monthlyBudget: result.monthlyBudget ?? current.settings.monthlyBudget },
    }));
    setEditing(null);
    const skipped = result.skipped
      ? ` ${result.skipped} ${result.skipped === 1 ? "row was" : "rows were"} skipped.`
      : "";
    flash(`Imported ${plural(result.entries.length, "play")}.${skipped}`);
    setSettingsOpen(false);
  }

  const emptyMessage =
    ledger.entries.length === 0
      ? `No plays yet. Log one and ${monthLabel(month)} starts counting against your ${money(ledger.settings.monthlyBudget)}.`
      : `No plays for ${[appFilter === "All" ? null : appFilter, sportFilter === "All" ? null : sportFilter, periodName].filter(Boolean).join(" · ")}.`;

  const form = (
    <EntryForm
      key={`${editing?.id ?? "new"}-${formNonce}`}
      editing={editing}
      showHeading={isDesktop}
      onSave={handleSave}
      onCancelEdit={cancelForm}
    />
  );

  return (
    <div className="min-h-dvh bg-background">
      <div className="h-[3px] bg-accent" />
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-5 lg:px-8 lg:pb-10">
        <header className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl uppercase leading-none tracking-[0.08em]">Lines</h1>
            <p className="mt-2 text-sm text-muted">PrizePicks and Betr, one ledger.</p>
          </div>
          <button type="button" onClick={() => setSettingsOpen(true)} className={`h-11 border border-line px-3 text-sm ${focusRing}`}>
            Settings
          </button>
        </header>

        {saveFailed ? (
          <p className="mb-4 border border-loss px-3 py-2 text-sm text-loss" role="status">
            Plays aren&apos;t saving in this browser. Export a backup before you leave.
          </p>
        ) : null}
        {bootNotice ? (
          <p className="mb-4 flex items-start justify-between gap-3 border border-line bg-panel px-3 py-2 text-sm" role="status">
            <span>{bootNotice}</span>
            <button type="button" onClick={dismissBootNotice} className={`shrink-0 text-muted ${focusRing}`}>
              Dismiss
            </button>
          </p>
        ) : null}
        {notice ? (
          <p className="mb-4 border border-line bg-panel px-3 py-2 text-sm" role="status">
            {notice}
          </p>
        ) : null}

        <div className="lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-8">
          {isDesktop ? <aside className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">{form}</aside> : null}
          <div className="min-w-0 space-y-4">
            <BudgetHero
              month={month}
              currentMonth={currentMonth}
              budget={ledger.settings.monthlyBudget}
              stats={budgetStats}
              onShift={(delta) => setMonth((current) => shiftMonth(current, delta))}
              onToday={() => setMonth(currentMonth)}
            />
            <FilterBar
              month={month}
              range={range}
              app={appFilter}
              sport={sportFilter}
              onRange={setRange}
              onApp={setAppFilter}
              onSport={setSportFilter}
            />
            {filtered ? (
              <SliceSummary
                label={`${appFilter === "All" ? "All apps" : appFilter} · ${sportFilter === "All" ? "All sports" : sportFilter} · ${periodName}`}
                stats={combinedStats}
                onClear={() => {
                  setAppFilter("All");
                  setSportFilter("All");
                  setRange("month");
                }}
              />
            ) : null}
            <Breakdowns
              periodLabel={periodName}
              appRows={APPS.map((key) => ({
                key,
                stats: summarize(sportScoped.filter((entry) => entry.app === key)),
              }))}
              sportRows={SPORTS.map((key) => ({
                key,
                stats: summarize(appScoped.filter((entry) => entry.sport === key)),
              }))}
              activeApp={appFilter}
              activeSport={sportFilter}
              onApp={(app: AppName) => setAppFilter((current) => (current === app ? "All" : app))}
              onSport={(sport: Sport) => setSportFilter((current) => (current === sport ? "All" : sport))}
            />
            <EntryFeed
              entries={combined}
              emptyMessage={emptyMessage}
              onStatus={setStatus}
              onEdit={edit}
              onDelete={remove}
              onStory={setStory}
            />
          </div>
        </div>
      </div>

      {!isDesktop && !modalOpen ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setFormNonce((nonce) => nonce + 1);
              setFormOpen(true);
            }}
            className={`h-12 w-full bg-accent text-sm font-semibold text-[#14180c] ${focusRing}`}
          >
            Log a play
          </button>
        </div>
      ) : null}

      {!isDesktop && formOpen ? (
        <Sheet title={editing ? "Edit play" : "Log a play"} onClose={cancelForm}>
          {form}
        </Sheet>
      ) : null}

      {settingsOpen ? (
        <SettingsSheet
          budget={ledger.settings.monthlyBudget}
          playCount={ledger.entries.length}
          onBudget={(monthlyBudget) => updateLedger((current) => ({ ...current, settings: { monthlyBudget } }))}
          onExportJson={() => downloadText(`lines-ledger-${todayISO()}.json`, toJSON(ledger), "application/json")}
          onExportCsv={() => downloadText(`lines-ledger-${todayISO()}.csv`, toCSV(ledger.entries), "text/csv")}
          onImport={applyImport}
          onErase={() => {
            updateLedger((current) => ({ ...current, entries: [] }));
            setEditing(null);
            flash("All plays erased.");
            setSettingsOpen(false);
          }}
          onClose={closeSettings}
        />
      ) : null}

      {story ? <StoryModal entry={story} onClose={closeStory} /> : null}
    </div>
  );
}

export function BankrollApp() {
  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!store.ready) return <TrackerSkeleton />;
  return <Tracker ledger={store.ledger} saveFailed={store.saveFailed} bootNotice={store.notice} />;
}
