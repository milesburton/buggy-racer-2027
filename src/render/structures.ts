import { text } from "./text.ts";

// Things built from shapes rather than sprites. Each is placed by a projected road position.

export type Projected = { x: number; y: number; w: number; scale: number };

const fill = (
  g: CanvasRenderingContext2D,
  colour: string,
  points: readonly (readonly [number, number])[]
) => {
  g.fillStyle = colour;
  g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath();
  g.fill();
};

const rect = (
  g: CanvasRenderingContext2D,
  colour: string,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  g.fillStyle = colour;
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

const WALL = 1.22;
const ROOF = 1.15;

/** One slice of a tunnel: two walls, the roof and a lamp now and then. */
export const drawTunnel = (
  g: CanvasRenderingContext2D,
  index: number,
  near: Projected,
  far: Projected
): void => {
  const tone = Math.floor(index / 3) % 2 === 0 ? 0 : 1;
  const top = (p: Projected) => p.y - p.w * ROOF;
  for (const side of [-1, 1]) {
    const edge = (p: Projected) => p.x + side * p.w * WALL;
    fill(g, ["#5c3830", "#4c2c28"][tone]!, [
      [edge(near), near.y],
      [edge(near), top(near)],
      [edge(far), top(far)],
      [edge(far), far.y],
    ]);
  }
  fill(g, ["#2c1c20", "#241418"][tone]!, [
    [near.x - near.w * WALL, top(near)],
    [near.x + near.w * WALL, top(near)],
    [far.x + far.w * WALL, top(far)],
    [far.x - far.w * WALL, top(far)],
  ]);
  if (index % 8 === 0) rect(g, "#f8e070", near.x - near.w / 8, top(near), near.w / 4, near.w / 20);
};

/** The rock face around a tunnel's mouth. */
export const drawPortal = (g: CanvasRenderingContext2D, p: Projected): void => {
  const open = p.w * WALL;
  const roof = p.y - p.w * ROOF;
  const crest = p.y - p.w * 2.1;
  fill(g, "#783828", [
    [p.x - p.w * 4, p.y],
    [p.x - p.w * 2.6, crest],
    [p.x + p.w * 2.4, crest - p.w * 0.2],
    [p.x + p.w * 4, p.y],
    [p.x + open, p.y],
    [p.x + open, roof],
    [p.x - open, roof],
    [p.x - open, p.y],
  ]);
  rect(g, "#f8d028", p.x - open, roof - p.w / 16, open * 2, p.w / 16);
};

/** A stretch of handrail on each side of a bridge deck, with a post now and then. */
export const drawRails = (
  g: CanvasRenderingContext2D,
  index: number,
  width: number,
  near: Projected,
  far: Projected
): void => {
  for (const side of [-1, 1]) {
    const x = (p: Projected) => p.x + side * p.w * (width + 0.1);
    const y = (p: Projected) => p.y - p.w * 0.16;
    fill(g, "#f8f8f8", [
      [x(near), y(near)],
      [x(far), y(far)],
      [x(far), y(far) + far.w * 0.03],
      [x(near), y(near) + near.w * 0.03],
    ]);
    if (index % 3 === 0)
      rect(g, "#a46430", x(near) - near.w / 60, y(near), near.w / 30, near.w * 0.16);
  }
};

/** Two posts and a pennant bar to drive between. `offset` and `half` are in road half-widths. */
export const drawGate = (
  g: CanvasRenderingContext2D,
  p: Projected,
  offset: number,
  half: number,
  taken: boolean
): void => {
  const left = p.x + (offset - half) * p.w;
  const right = p.x + (offset + half) * p.w;
  const top = p.y - p.w * 0.55;
  const post = p.w * 0.06;
  const colour = taken ? "#48b83c" : "#2858d8";
  for (const x of [left - post, right]) {
    rect(g, "#101018", x - 1, top, post + 2, p.y - top);
    rect(g, colour, x, top, post, p.y - top);
  }
  rect(g, taken ? "#48b83c" : "#f8d028", left - post, top, right - left + post * 2, post);
  for (let i = 0; i < 4; i++) {
    const at = left + ((right - left) * (i + 0.5)) / 4;
    const size = (right - left) / 10;
    fill(g, i % 2 === 0 ? "#d82828" : "#f8f8f8", [
      [at - size, top + post],
      [at + size, top + post],
      [at, top + post + size * 1.8],
    ]);
  }
};

/** An overhead board naming the two ways on. */
export const drawGantry = (
  g: CanvasRenderingContext2D,
  p: Projected,
  labels: readonly [string, string]
): void => {
  const half = p.w * 1.35;
  const height = p.w * 0.34;
  const top = p.y - p.w * 1.15;
  const post = Math.max(1, p.w / 30);
  rect(g, "#80808c", p.x - half, top, post, p.y - top);
  rect(g, "#80808c", p.x + half - post, top, post, p.y - top);
  rect(g, "#101018", p.x - half, top, half * 2, height);
  rect(g, "#1e7a2a", p.x - half + 1, top + 1, half - 2, height - 2);
  rect(g, "#2858d8", p.x + 1, top + 1, half - 2, height - 2);
  // Text only once the board is big enough to hold it.
  const longest = Math.max(...labels.map((l) => l.length + 2)) * 4;
  const scale = Math.floor(Math.min(height / 7, half / longest));
  if (scale < 1) return;
  const y = top + Math.round((height - 5 * scale) / 2);
  text(g, `< ${labels[0]}`, p.x - half / 2, y, "#f8f8f8", scale, "centre");
  text(g, `${labels[1]} >`, p.x + half / 2, y, "#f8f8f8", scale, "centre");
};
