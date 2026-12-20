"use client";

import { useEffect } from "react";
import type { AppName } from "@/lib/types";

export const numClass =
  "font-[family-name:var(--font-display)] font-semibold tabular-nums tracking-tight";

export const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted";

export const fieldClass =
  "w-full border border-line bg-background px-3 text-base text-foreground outline-none transition-colors focus:border-accent";

export const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={`border border-line bg-panel ${className}`}>{children}</section>;
}

export function Chip({
  active,
  onClick,
  children,
  size = "sm",
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  size?: "sm" | "md";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${size === "md" ? "h-11 px-3" : "h-9 px-3"} shrink-0 text-sm transition-colors ${focusRing} ${
        active ? "bg-foreground text-background" : "border border-line text-muted hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

export function AppBadge({ app }: { app: AppName }) {
  const tone =
    app === "PrizePicks" ? "bg-[#241B3D] text-[#DDD0FF]" : "bg-[#1C2914] text-accent";
  return (
    <span className={`inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${tone}`}>
      {app}
    </span>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="sheet-up max-h-[92dvh] w-full overflow-y-auto border border-line bg-background p-4 sm:max-w-md"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-2xl uppercase leading-none tracking-wide">{title}</h2>
          <button type="button" onClick={onClose} className={`text-sm text-muted ${focusRing}`}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function toneClass(tone: "win" | "loss" | "flat"): string {
  if (tone === "win") return "text-win";
  if (tone === "loss") return "text-loss";
  return "text-muted";
}
