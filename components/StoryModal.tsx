"use client";

import { useEffect, useRef, useState } from "react";
import type { Entry } from "@/lib/types";
import {
  downloadCanvas,
  drawStoryCard,
  ensureStoryFonts,
  readStoryFonts,
  storyFilename,
} from "@/lib/story-card";
import { focusRing } from "@/components/ui";

export function StoryModal({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    async function draw(target: HTMLCanvasElement) {
      try {
        const fonts = readStoryFonts();
        await ensureStoryFonts(fonts);
        if (cancelled) return;
        drawStoryCard(target, entry, fonts);
        setReady(true);
      } catch {
        if (!cancelled) setError("The story graphic couldn't be drawn.");
      }
    }

    void draw(canvas);
    return () => {
      cancelled = true;
    };
  }, [entry]);

  async function download() {
    const canvas = canvasRef.current;
    if (!canvas || !ready) return;
    try {
      await downloadCanvas(canvas, storyFilename(entry));
    } catch {
      setError("The PNG didn't download. Try again.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 sm:items-center" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Story card"
        className="sheet-up max-h-[100dvh] w-full max-w-md overflow-y-auto bg-background p-4"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl uppercase leading-none tracking-wide">Story card</h2>
            <p className="mt-2 text-sm text-muted">A 1080×1920 image for Instagram Stories.</p>
          </div>
          <button type="button" onClick={onClose} className={`text-sm text-muted ${focusRing}`}>
            Close
          </button>
        </div>

        <p className="sr-only">
          {entry.app} {entry.sport} {entry.entryType}. {entry.status}. {entry.notes}
        </p>
        {!ready && !error ? <div className="aspect-[9/16] w-full bg-panel" /> : null}
        {error ? <p className="text-sm text-loss">{error}</p> : null}
        <canvas
          ref={canvasRef}
          width={1080}
          height={1920}
          className={ready ? "block h-auto w-full border border-line" : "hidden"}
        />

        <div className="sticky bottom-0 mt-4 bg-background pt-3">
          <button
            type="button"
            onClick={() => void download()}
            disabled={!ready}
            className={`h-12 w-full bg-accent text-sm font-semibold text-[#14180c] disabled:opacity-40 ${focusRing}`}
          >
            Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}
