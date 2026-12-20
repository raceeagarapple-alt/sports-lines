"use client";

import { monthLabel } from "@/lib/format";
import { APPS, SPORTS, type AppFilter, type RangeFilter, type SportFilter } from "@/lib/types";
import { Chip } from "@/components/ui";

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

export function FilterBar({
  month,
  range,
  app,
  sport,
  onRange,
  onApp,
  onSport,
}: {
  month: string;
  range: RangeFilter;
  app: AppFilter;
  sport: SportFilter;
  onRange: (range: RangeFilter) => void;
  onApp: (app: AppFilter) => void;
  onSport: (sport: SportFilter) => void;
}) {
  return (
    <div className="space-y-3">
      <Group label="Period">
        <Chip active={range === "month"} onClick={() => onRange("month")}>
          {monthLabel(month)}
        </Chip>
        <Chip active={range === "all"} onClick={() => onRange("all")}>
          All time
        </Chip>
      </Group>
      <Group label="App">
        <Chip active={app === "All"} onClick={() => onApp("All")}>
          All
        </Chip>
        {APPS.map((name) => (
          <Chip key={name} active={app === name} onClick={() => onApp(name)}>
            {name}
          </Chip>
        ))}
      </Group>
      <Group label="Sport">
        <Chip active={sport === "All"} onClick={() => onSport("All")}>
          All
        </Chip>
        {SPORTS.map((name) => (
          <Chip key={name} active={sport === name} onClick={() => onSport(name)}>
            {name}
          </Chip>
        ))}
      </Group>
    </div>
  );
}
