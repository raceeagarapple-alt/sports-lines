import { formatMultiplier, formatStoryDate, money, roundCents, signedMoney } from "./format";
import { profitOf } from "./stats";
import type { Entry } from "./types";

export const STORY_W = 1080;
export const STORY_H = 1920;

export interface StoryFonts {
  display: string;
  body: string;
}

const INK = "#F4F7F4";
const MUTED = "#93A099";
const LIME = "#D6FF4A";
const LINE = "#2A3338";
const BG = "#090B0D";

function font(weight: number, size: number, family: string): string {
  return `${weight} ${size}px ${family}`;
}

function trackedWidth(ctx: CanvasRenderingContext2D, text: string, tracking: number): number {
  return [...text].reduce((width, character, index) => {
    return width + ctx.measureText(character).width + (index === text.length - 1 ? 0 : tracking);
  }, 0);
}

function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
): number {
  let cursor = x;
  for (const character of text) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + tracking;
  }
  return cursor;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const lines: string[] = [];
  const paragraphs = text.split(/\n/).map((paragraph) => paragraph.trim()).filter(Boolean);

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/);
    let current = "";
    for (const word of words) {
      let piece = word;
      while (ctx.measureText(piece).width > maxWidth && piece.length > 1) {
        let cut = piece.length - 1;
        while (cut > 1 && ctx.measureText(piece.slice(0, cut)).width > maxWidth) cut -= 1;
        const head = current ? `${current} ${piece.slice(0, cut)}` : piece.slice(0, cut);
        lines.push(head);
        current = "";
        piece = piece.slice(cut);
      }
      const test = current ? `${current} ${piece}` : piece;
      if (current && ctx.measureText(test).width > maxWidth) {
        lines.push(current);
        current = piece;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }

  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1] ?? "";
  while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

function stakeLine(entry: Entry): string {
  const stake = money(entry.stake);
  const pays = money(roundCents(entry.stake * entry.multiplier));
  if (entry.status === "Pending") return `${stake} stake   ·   ${pays} if it hits`;
  if (entry.status === "Won") return `${stake} stake   ·   paid ${pays}`;
  if (entry.status === "Lost") return `${stake} stake   ·   paid ${money(0)}`;
  return `${stake} stake returned`;
}

function resultMoney(entry: Entry): string {
  if (entry.status === "Pending") {
    return `${signedMoney(roundCents(entry.stake * (entry.multiplier - 1)))} if it hits`;
  }
  return signedMoney(profitOf(entry) ?? 0);
}

function resultStyle(status: Entry["status"]): { fill: string; text: string; stroke: string | null } {
  if (status === "Won") return { fill: "#3DDC97", text: "#062116", stroke: null };
  if (status === "Lost") return { fill: "#FF5C6C", text: "#2A060A", stroke: null };
  if (status === "Push") return { fill: "#D5DDE4", text: "#14181C", stroke: null };
  return { fill: "#14120C", text: "#E4B15A", stroke: "#E4B15A" };
}

export async function ensureStoryFonts(fonts: StoryFonts): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load(font(700, 160, fonts.display)),
      document.fonts.load(font(600, 32, fonts.body)),
      document.fonts.load(font(500, 48, fonts.body)),
    ]);
    await document.fonts.ready;
  } catch {
    // The card still draws with fallback fonts.
  }
}

export function readStoryFonts(): StoryFonts {
  const style = getComputedStyle(document.documentElement);
  return {
    display: style.getPropertyValue("--font-display").trim() || "sans-serif",
    body: style.getPropertyValue("--font-body").trim() || "sans-serif",
  };
}

export function drawStoryCard(canvas: HTMLCanvasElement, entry: Entry, fonts: StoryFonts): void {
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  ctx.fillStyle = LIME;
  ctx.fillRect(0, 0, STORY_W, 10);

  ctx.font = font(600, 26, fonts.body);
  ctx.fillStyle = LIME;
  drawTracked(ctx, "LINES", 80, 230, 5);

  ctx.fillStyle = MUTED;
  ctx.font = font(500, 26, fonts.body);
  ctx.textAlign = "right";
  ctx.fillText(formatStoryDate(entry.date), 1000, 230);
  ctx.textAlign = "left";

  const badge = entry.app === "PrizePicks" ? "PRIZEPICKS" : "BETR";
  const badgeBg = entry.app === "PrizePicks" ? "#241B3D" : "#1C2914";
  const badgeFg = entry.app === "PrizePicks" ? "#DDD0FF" : LIME;
  ctx.font = font(600, 24, fonts.body);
  const badgeWidth = trackedWidth(ctx, badge, 3) + 40;
  ctx.fillStyle = badgeBg;
  ctx.fillRect(80, 300, badgeWidth, 52);
  ctx.fillStyle = badgeFg;
  drawTracked(ctx, badge, 100, 314, 3);

  ctx.fillStyle = INK;
  ctx.font = font(700, 128, fonts.display);
  ctx.fillText(entry.sport.toUpperCase(), 80, 390);

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 30, fonts.body);
  drawTracked(ctx, entry.entryType.toUpperCase(), 80, 540, 4);

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 610);
  ctx.lineTo(1000, 610);
  ctx.stroke();

  const notes = entry.notes.trim();
  if (notes) {
    ctx.fillStyle = MUTED;
    ctx.font = font(600, 22, fonts.body);
    drawTracked(ctx, "THE PICK", 80, 646, 4);
    ctx.fillStyle = INK;
    ctx.font = font(500, 42, fonts.body);
    const lines = wrapLines(ctx, notes, 920, 5);
    lines.forEach((line, index) => {
      ctx.fillText(line, 80, 696 + index * 56);
    });
  }

  ctx.fillStyle = MUTED;
  ctx.font = font(600, 22, fonts.body);
  drawTracked(ctx, "MULTIPLIER", 80, 1040, 4);

  const multiplier = formatMultiplier(entry.multiplier);
  let size = 150;
  ctx.font = font(700, size, fonts.display);
  while (size > 80 && ctx.measureText(multiplier).width > 920) {
    size -= 6;
    ctx.font = font(700, size, fonts.display);
  }
  ctx.fillStyle = INK;
  ctx.fillText(multiplier, 80, 1084);

  ctx.fillStyle = "#C9D2CB";
  ctx.font = font(500, 32, fonts.body);
  ctx.fillText(stakeLine(entry), 80, 1268);

  const panel = resultStyle(entry.status);
  ctx.fillStyle = panel.fill;
  ctx.fillRect(80, 1360, 920, 240);
  if (panel.stroke) {
    ctx.strokeStyle = panel.stroke;
    ctx.lineWidth = 3;
    ctx.strokeRect(80, 1360, 920, 240);
  }

  ctx.fillStyle = panel.text;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = font(700, 96, fonts.display);
  ctx.fillText(entry.status.toUpperCase(), 540, 1452);
  ctx.font = font(600, 36, fonts.body);
  ctx.fillText(resultMoney(entry), 540, 1532);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

export function storyFilename(entry: Entry): string {
  return `lines-${entry.app.toLowerCase()}-${entry.sport.toLowerCase()}-${entry.date}.png`;
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("PNG failed"));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      resolve();
    }, "image/png");
  });
}
