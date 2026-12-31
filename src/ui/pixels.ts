import { GLYPH_WIDTH, glyph, textWidth } from "../render/art.ts";

// Pixel shapes for the cabinet, as SVG path data: the game's own lettering and a steering wheel.

const square = (x: number, y: number) => `M${x} ${y}h1v1h-1z`;

const pathOf = (rows: readonly string[], left = 0): string =>
  rows
    .flatMap((row, y) => [...row].flatMap((on, x) => (on === "#" ? [square(left + x, y)] : [])))
    .join("");

/** A word in the game's 3x5 font: the path and the width of its box. */
export const lettering = (word: string): { readonly d: string; readonly width: number } => ({
  d: [...word].map((c, i) => pathOf(glyph(c), i * (GLYPH_WIDTH + 1))).join(""),
  width: textWidth(word),
});

export const WHEEL_SIZE = 32;

type Part = "rim" | "grip" | "spoke" | "hub" | "mark";

const partAt = (x: number, y: number): Part | undefined => {
  const dx = x + 0.5 - WHEEL_SIZE / 2;
  const dy = y + 0.5 - WHEEL_SIZE / 2;
  const r = Math.hypot(dx, dy);
  if (r > 16) return undefined;
  // The stripe at the top shows how far the wheel is turned.
  if (r > 11.5) return dy < 0 && Math.abs(dx) < 2 ? "mark" : Math.abs(dy) < 6 ? "grip" : "rim";
  if (r < 5) return "hub";
  const across = Math.abs(dy) < 2;
  const down = dy > 0 && Math.abs(dx) < 2;
  return across || down ? "spoke" : undefined;
};

/** Path data for one part of the wheel. */
export const wheelPart = (part: Part): string =>
  pathOf(
    Array.from({ length: WHEEL_SIZE }, (_, y) =>
      Array.from({ length: WHEEL_SIZE }, (_, x) => (partAt(x, y) === part ? "#" : ".")).join("")
    )
  );

export const WHEEL_PARTS: readonly Part[] = ["rim", "grip", "spoke", "hub", "mark"];
