import type { Segment, Thing } from "../engine/course.ts";
import { type Race, segmentAt } from "../engine/race.ts";
import { ROAD_WIDTH, SEGMENT_LENGTH } from "../engine/rules.ts";
import type { Sprite, Sprites } from "./sprites.ts";
import { text } from "./text.ts";
import { type Palette, PALETTES } from "./themes.ts";

// Classic pseudo-3D: each road segment is projected to a horizontal strip, nearest first, and
// sprites are drawn back to front, scaled by distance.

export const WIDTH = 320;
export const HEIGHT = 200;

const CAMERA_HEIGHT = 1000;
export const CAMERA_DEPTH = 1 / Math.tan(((100 / 2) * Math.PI) / 180);
const DRAW_DISTANCE = 160;
/** How far ahead of the camera the buggy sits. */
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
/** Sprite pixels per world unit at scale 1 (sets how big things look against the road). */
const SPRITE_UNITS = 40;

const wrap = (v: number, size: number) => ((v % size) + size) % size;

const drawHills = (
  g: CanvasRenderingContext2D,
  shift: number,
  colour: string,
  base: number,
  tall: number,
  sea: boolean
) => {
  g.fillStyle = colour;
  for (let i = 0; i < 7; i++) {
    const x = wrap(i * 61 - shift, 427) - 60;
    const h = tall + ((i * 37) % 13);
    const w = 34 + ((i * 13) % 20);
    if (sea) {
      // Low headlands rising out of the water.
      g.fillRect(x, base - h / 3, w, h / 3);
      g.fillRect(x + 8, base - h / 2, w - 20, h / 6 + 1);
    } else {
      g.fillRect(x, base - h, w, h);
      g.fillRect(x + 6, base - h - 4, 20, 4);
    }
  }
};

const drawSky = (g: CanvasRenderingContext2D, p: Palette, shift: number, horizon: number) => {
  const band = Math.ceil(horizon / p.sky.length);
  for (const [i, c] of p.sky.entries()) {
    g.fillStyle = c;
    g.fillRect(0, i * band, WIDTH, band);
  }
  g.fillStyle = p.sun;
  g.fillRect(wrap(250 - Math.round(shift * 0.1), WIDTH), 48, 14, 14);
  if (p.sea) {
    g.fillStyle = "#1c5890";
    g.fillRect(0, horizon - 10, WIDTH, 10);
    g.fillStyle = "#c0e4f0";
    for (let i = 0; i < 12; i++)
      g.fillRect(wrap(i * 47 - shift * 0.2, WIDTH), horizon - 8 + (i % 3) * 3, 9, 1);
  }
  drawHills(g, shift * 0.15, p.hills[0], horizon - (p.sea ? 8 : 0), 18, p.sea);
  drawHills(g, shift * 0.3, p.hills[1], horizon, 9, p.sea);
};

type Projected = { x: number; y: number; w: number; scale: number };

const project = (wy: number, wz: number, camX: number, camY: number, camZ: number): Projected => {
  const scale = CAMERA_DEPTH / Math.max(1, wz - camZ);
  return {
    x: Math.round(WIDTH / 2 - scale * camX * (WIDTH / 2)),
    y: Math.round(HEIGHT / 2 - scale * (wy - camY) * (HEIGHT / 2)),
    w: Math.round(scale * ROAD_WIDTH * (WIDTH / 2)),
    scale,
  };
};

/** A strip between two projected edges, from side `a` to side `b` in road half-widths. */
const strip = (
  g: CanvasRenderingContext2D,
  p1: Projected,
  p2: Projected,
  a: number,
  b: number,
  colour: string
) => {
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(p1.x + a * p1.w, p1.y);
  g.lineTo(p2.x + a * p2.w, p2.y);
  g.lineTo(p2.x + b * p2.w, p2.y);
  g.lineTo(p1.x + b * p1.w, p1.y);
  g.closePath();
  g.fill();
};

const drawLine = (g: CanvasRenderingContext2D, s: Segment, p1: Projected, p2: Projected) => {
  const cells = 16;
  for (let i = 0; i < cells; i++) {
    const colour = s.finish ? (i % 2 === 0 ? "#101018" : "#f8f8f8") : "#f8d028";
    strip(g, p1, p2, -1 + (2 * i) / cells, -1 + (2 * (i + 1)) / cells, colour);
  }
};

const drawSegment = (
  g: CanvasRenderingContext2D,
  p: Palette,
  s: Segment,
  p1: Projected,
  p2: Projected
) => {
  const tone = Math.floor(s.index / 3) % 2 === 0 ? 0 : 1;
  g.fillStyle = p.ground[tone];
  g.fillRect(0, p2.y, WIDTH, p1.y - p2.y);
  strip(g, p1, p2, -8 / 7, 8 / 7, p.rumble[tone]);
  strip(g, p1, p2, -1, 1, p.road[tone]);
  if (tone === 0)
    for (const lane of [-1 / 3, 1 / 3]) strip(g, p1, p2, lane - 1 / 40, lane + 1 / 40, "#f0e0c0");
  if (s.checkpoint || s.finish) drawLine(g, s, p1, p2);
};

const drawSprite = (
  g: CanvasRenderingContext2D,
  sprite: Sprite,
  worldW: number,
  p: Projected,
  offsetX: number,
  clipY: number
) => {
  const w = Math.max(1, Math.round(p.scale * worldW * (WIDTH / 2)));
  const h = Math.max(1, Math.round((w * sprite.height) / sprite.width));
  const x = Math.round(p.x + p.scale * offsetX * (WIDTH / 2) - w / 2);
  const y = p.y - h;
  const visible = Math.min(h, clipY - y);
  if (visible <= 0) return;
  g.drawImage(sprite, 0, 0, sprite.width, (sprite.height * visible) / h, x, y, w, visible);
};

const drawBanner = (g: CanvasRenderingContext2D, p: Projected, label: string, clipY: number) => {
  const postW = Math.max(1, Math.round(p.w / 30));
  const postH = Math.round(p.w * 0.9);
  const top = p.y - postH;
  if (top >= clipY) return;
  g.fillStyle = "#80808c";
  g.fillRect(p.x - p.w * 1.1 - postW, top, postW, Math.min(postH, clipY - top));
  g.fillRect(p.x + p.w * 1.1, top, postW, Math.min(postH, clipY - top));
  const bannerH = Math.max(2, Math.round(p.w / 7));
  g.fillStyle = label === "FINISH" ? "#101018" : "#d82828";
  g.fillRect(p.x - p.w * 1.1, top, p.w * 2.2 + postW, bannerH);
  const scale = Math.max(1, Math.floor(bannerH / 7));
  if (bannerH >= 7)
    text(g, label, p.x, top + Math.round((bannerH - 5 * scale) / 2), "#f8f8f8", scale, "centre");
};

const TALL: ReadonlySet<Thing["kind"]> = new Set(["tree", "cactus", "sign", "flag"]);

const drawThing = (
  g: CanvasRenderingContext2D,
  sprites: Sprites,
  t: Thing,
  p: Projected,
  clipY: number
) => {
  const sprite = t.kind === "flag" ? sprites.flags[t.colour ?? 0]! : sprites[t.kind];
  const worldW = TALL.has(t.kind)
    ? (sprite.width * ROAD_WIDTH) / SPRITE_UNITS
    : t.halfWidth * 2 * ROAD_WIDTH;
  drawSprite(g, sprite, worldW, p, t.x * ROAD_WIDTH, clipY);
};

/** The backdrop drifts as the road bends: the sum of the bends driven so far, plus where you are. */
const skyShift = (r: Race): number =>
  r.course.segments
    .slice(0, segmentAt(r.course, r.z).index)
    .reduce((total, s) => total + s.curve, 0) *
    2 +
  r.x * 30;

const cameraY = (r: Race): number => {
  const under = segmentAt(r.course, r.z + PLAYER_Z);
  const nextY = segmentAt(r.course, r.z + PLAYER_Z + SEGMENT_LENGTH).y;
  const along = ((r.z + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  return under.y + (nextY - under.y) * along + CAMERA_HEIGHT;
};

type Drawn = { readonly seg: Segment; readonly p: Projected; readonly clip: number };

/** Draws the road nearest first, returning where each segment's sprites go. */
const drawRoad = (g: CanvasRenderingContext2D, palette: Palette, r: Race): readonly Drawn[] => {
  const segs = r.course.segments;
  const base = segmentAt(r.course, r.z);
  const percent = (r.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const camY = cameraY(r);
  const camX = r.x * ROAD_WIDTH;
  let clip = HEIGHT;
  let x = 0;
  let dx = -(base.curve * percent);
  return segs.slice(base.index, base.index + DRAW_DISTANCE).flatMap((seg) => {
    const next = segs[seg.index + 1];
    if (!next) return [];
    const z1 = seg.index * SEGMENT_LENGTH;
    // Bends shift each strip sideways by the curve built up so far (x) and in this strip (dx).
    const p1 = project(seg.y, z1, camX - x, camY, r.z);
    const p2 = project(next.y, z1 + SEGMENT_LENGTH, camX - x - dx, camY, r.z);
    x += dx;
    dx += seg.curve;
    const item = { seg, p: p1, clip };
    if (z1 > r.z && p2.y < p1.y && p2.y < clip) {
      drawSegment(g, palette, seg, p1, p2);
      clip = p2.y;
    }
    return [item];
  });
};

/** Sky, road and everything beside it. */
export const drawScene = (g: CanvasRenderingContext2D, sprites: Sprites, r: Race): void => {
  const palette = PALETTES[r.course.theme];
  drawSky(g, palette, skyShift(r), HEIGHT / 2 + 6);
  const drawn = drawRoad(g, palette, r);
  for (const { seg, p, clip } of drawn.slice(1).reverse()) {
    if (seg.checkpoint) drawBanner(g, p, "CHECKPOINT", clip);
    if (seg.finish) drawBanner(g, p, "FINISH", clip);
    for (const [n, t] of seg.things.entries())
      if (!(t.kind === "flag" && r.used.has(`${seg.index}:${n}`)))
        drawThing(g, sprites, t, p, clip);
  }
};
