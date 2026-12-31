import { GLYPH_WIDTH, glyph, textWidth } from "./art.ts";

type Align = "left" | "centre" | "right";

const leftEdge = (x: number, width: number, align: Align): number => {
  if (align === "left") return x;
  return align === "centre" ? Math.round(x - width / 2) : x - width;
};

/** Draws pixel text with a one-pixel dark shadow. */
export const text = (
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  colour: string,
  scale = 1,
  align: Align = "left"
): void => {
  const left = leftEdge(x, textWidth(s, scale), align);
  const lit = [...s].flatMap((c, i) =>
    glyph(c).flatMap((row, gy) =>
      [...row].flatMap((on, gx) =>
        on === "#" ? [[left + (i * (GLYPH_WIDTH + 1) + gx) * scale, y + gy * scale] as const] : []
      )
    )
  );
  g.fillStyle = "#101018";
  for (const [px, py] of lit) g.fillRect(px + scale, py + scale, scale, scale);
  g.fillStyle = colour;
  for (const [px, py] of lit) g.fillRect(px, py, scale, scale);
};
