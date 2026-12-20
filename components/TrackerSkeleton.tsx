export function TrackerSkeleton() {
  return (
    <div className="min-h-dvh bg-background" aria-busy="true" aria-label="Loading ledger">
      <div className="h-[3px] bg-accent" />
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="h-8 w-24 bg-panel" />
        <div className="mt-6 h-44 border border-line bg-panel" />
        <div className="mt-4 h-24 border border-line bg-panel" />
        <div className="mt-4 h-40 border border-line bg-panel" />
      </div>
    </div>
  );
}
