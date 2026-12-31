import { type Segment, SPLIT_SEGMENTS, type Thing } from "../engine/course.ts";
import { type Race, segmentAt } from "../engine/race.ts";
import type { Fork } from "../engine/route.ts";
import { LOOP_LENGTH, LOOP_RADIUS, PLAYER_Z, ROAD_WIDTH, SEGMENT_LENGTH } from "../engine/rules.ts";
import { drawFloor, drawRing } from "./loop.ts";
import { type Camera, pitchAt, trackAt, upAt } from "./project3d.ts";
import type { Sprite, Sprites } from "./sprites.ts";
import {
  drawGantry,
  drawGate,
  drawPortal,
  drawRails,
  drawTunnel,
  type Projected,
} from "./structures.ts";
import { text } from "./text.ts";
import { type Palette, PALETTES } from "./themes.ts";

// Classic pseudo-3D: each road segment is projected to a horizontal strip, nearest first, and
// sprites are drawn back to front, scaled by distance. Loops are drawn in true 3D.

export const WIDTH = 320;
export const HEIGHT = 200;

const CAMERA_HEIGHT = 1000;
export const CAMERA_DEPTH = 1 / Math.tan(((100 / 2) * Math.PI) / 180);
const DRAW_DISTANCE = 160;
/** Sprite pixels per world unit at scale 1 (sets how big things look against the road). */
const SPRITE_UNITS = 40;
/** How far apart the two roads of a fork swing, each side of where one road was. */
const SPREAD = 1.7;
/** How far past a fork the road not taken is still drawn. */
const OTHER_VISIBLE = 110;
/** The segment on which the middle of a loop stands. */
const RING_AT = Math.round(PLAYER_Z / SEGMENT_LENGTH);

/** Nearer than this, things would swell to fill the screen as they pass; they are already behind. */
const TOO_CLOSE = PLAYER_Z * 0.75;

const LENS = { width: WIDTH, height: HEIGHT, focal: CAMERA_DEPTH };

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

const drawHorizon = (g: CanvasRenderingContext2D, p: Palette, shift: number, horizon: number) => {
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

/** Sky bands stacked away from the horizon; `up` is -1 once the world is upside down. */
const drawSky = (g: CanvasRenderingContext2D, p: Palette, horizon: number, up: 1 | -1) => {
  g.fillStyle = p.sky[0]!;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const band = Math.ceil((HEIGHT / 2 + 6) / p.sky.length);
  for (const [i, c] of p.sky.toReversed().entries()) {
    g.fillStyle = c;
    g.fillRect(0, up === 1 ? horizon - (i + 1) * band : horizon + i * band, WIDTH, band);
  }
};

const project = (wy: number, wz: number, camX: number, camY: number, camZ: number): Projected => {
  const scale = CAMERA_DEPTH / Math.max(1, wz - camZ);
  return {
    x: Math.round(WIDTH / 2 - scale * camX * (WIDTH / 2)),
    y: Math.round(HEIGHT / 2 - scale * (wy - camY) * (HEIGHT / 2)),
    w: Math.round(scale * ROAD_WIDTH * (WIDTH / 2)),
    scale,
  };
};

/** One road surface across a strip: where its middle is at each end, and how wide. */
type Ribbon = {
  readonly near: number;
  readonly far: number;
  readonly nearWidth: number;
  readonly farWidth: number;
};

/** A band of a ribbon, from `a` to `b` across it (-1 and 1 are its edges), plus a shift. */
const band = (
  g: CanvasRenderingContext2D,
  p1: Projected,
  p2: Projected,
  r: Ribbon,
  a: number,
  b: number,
  colour: string
) => {
  const at = (p: Projected, mid: number, width: number, k: number) => p.x + (mid + k * width) * p.w;
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(at(p1, r.near, r.nearWidth, a), p1.y);
  g.lineTo(at(p2, r.far, r.farWidth, a), p2.y);
  g.lineTo(at(p2, r.far, r.farWidth, b), p2.y);
  g.lineTo(at(p1, r.near, r.nearWidth, b), p1.y);
  g.closePath();
  g.fill();
};

const smooth = (t: number): number => (1 - Math.cos(Math.min(1, Math.max(0, t)) * Math.PI)) / 2;

const spread = (segments: number): number => SPREAD * smooth(segments / SPLIT_SEGMENTS);

/** Where the two roads of a fork lie, seen from a buggy `past` segments into it. */
const forkOffsets = (fork: Fork, index: number, past: number) => {
  const sign = fork.side === "left" ? -1 : 1;
  const into = index - fork.start;
  const left = fork.end - index;
  const main = sign * (spread(into) - spread(past));
  if (left <= SPLIT_SEGMENTS) return { main, other: -sign * 2 * spread(left), preview: undefined };
  if (into >= OTHER_VISIBLE) return { main, other: undefined, preview: undefined };
  return { main, other: -sign * (spread(into) + spread(past)), preview: fork.other[into] };
};

type Lane = {
  /** Sideways shift of the road being driven. */
  readonly main: number;
  /** And of the other road of a fork, if it shows. */
  readonly other: number | undefined;
  readonly preview: Segment | undefined;
};

const STRAIGHT: Lane = { main: 0, other: undefined, preview: undefined };

const laneAt = (r: Race, index: number): Lane => {
  const fork = r.route.forks.find((f) => index >= f.start && index < f.end);
  if (!fork) return STRAIGHT;
  return forkOffsets(fork, index, Math.max(0, r.z / SEGMENT_LENGTH - fork.start));
};

/** Puddles stretch a few segments beyond where they are struck, under the buggy. */
const puddlesOn = (r: Race, index: number): readonly Thing[] =>
  r.route.segments
    .slice(Math.max(0, index - 7), index + 1)
    .flatMap((s) => s.things.filter((t) => t.kind === "water"));

const drawSegment = (
  g: CanvasRenderingContext2D,
  palette: Palette,
  r: Race,
  s: Segment,
  p1: Projected,
  p2: Projected
) => {
  const tone = Math.floor(s.index / 3) % 2 === 0 ? 0 : 1;
  g.fillStyle = s.zone === "bridge" ? ["#2870b0", "#1c5890"][tone]! : palette.ground[tone];
  g.fillRect(0, p2.y, WIDTH, p1.y - p2.y);
  const here = laneAt(r, s.index);
  const next = laneAt(r, s.index + 1);
  const nextWidth = r.route.segments[s.index + 1]?.width ?? s.width;
  const main = { near: here.main, far: next.main, nearWidth: s.width, farWidth: nextWidth };
  const other =
    here.other === undefined
      ? []
      : [{ near: here.other, far: next.other ?? here.other, nearWidth: 1, farWidth: 1 }];
  const ribbons = [...other, main];
  for (const rib of ribbons) band(g, p1, p2, rib, -8 / 7, 8 / 7, palette.rumble[tone]);
  for (const rib of ribbons) band(g, p1, p2, rib, -1, 1, palette.road[tone]);
  if (tone === 0)
    for (const rib of ribbons)
      for (const lane of [-1 / 3, 1 / 3])
        band(g, p1, p2, rib, lane - 1 / 40, lane + 1 / 40, "#f0e0c0");
  for (const t of puddlesOn(r, s.index)) {
    band(g, p1, p2, main, t.x - t.halfWidth, t.x + t.halfWidth, "#3878d0");
    band(g, p1, p2, main, t.x - t.halfWidth / 2, t.x, tone === 0 ? "#88c0f0" : "#c0e4f0");
  }
  if (s.checkpoint || s.finish) {
    const cells = 16;
    for (let i = 0; i < cells; i++) {
      const colour = s.finish ? (i % 2 === 0 ? "#101018" : "#f8f8f8") : "#f8d028";
      band(g, p1, p2, main, -1 + (2 * i) / cells, -1 + (2 * (i + 1)) / cells, colour);
    }
  }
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
  offset: number,
  clipY: number,
  taken: boolean
) => {
  if (t.kind === "water") return;
  if (t.kind === "gate") {
    if (p.y <= clipY) drawGate(g, p, t.x + offset, t.halfWidth, taken);
    return;
  }
  if (t.kind === "flag" && taken) return;
  const sprite = t.kind === "flag" ? sprites.flags[t.colour ?? 0]! : sprites[t.kind];
  const worldW = TALL.has(t.kind)
    ? (sprite.width * ROAD_WIDTH) / SPRITE_UNITS
    : t.halfWidth * 2 * ROAD_WIDTH;
  drawSprite(g, sprite, worldW, p, (t.x + offset) * ROAD_WIDTH, clipY);
};

/** The backdrop drifts as the road bends: the sum of the bends driven so far, plus where you are. */
const skyShift = (r: Race): number =>
  r.route.segments
    .slice(0, segmentAt(r.route, r.z).index)
    .reduce((total, s) => total + s.curve, 0) *
    2 +
  r.x * 30;

const cameraY = (r: Race): number => {
  const under = segmentAt(r.route, r.z + PLAYER_Z);
  const nextY = segmentAt(r.route, r.z + PLAYER_Z + SEGMENT_LENGTH).y;
  const along = ((r.z + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  return under.y + (nextY - under.y) * along + CAMERA_HEIGHT;
};

type Drawn = {
  readonly seg: Segment;
  readonly p: Projected;
  readonly far: Projected;
  readonly clip: number;
};

/** Draws the road nearest first, returning where each segment's sprites go. */
const drawRoad = (g: CanvasRenderingContext2D, palette: Palette, r: Race): readonly Drawn[] => {
  const segs = r.route.segments;
  const base = segmentAt(r.route, r.z);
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
    const item = { seg, p: p1, far: p2, clip };
    if (z1 > r.z && p2.y < p1.y && p2.y < clip) {
      drawSegment(g, palette, r, seg, p1, p2);
      clip = p2.y;
    }
    return [item];
  });
};

/** The nearest loop still to be driven, or being left behind. */
const loopInView = (r: Race): Segment | undefined => {
  const here = segmentAt(r.route, r.z).index;
  return r.route.segments
    .slice(Math.max(0, here - RING_AT - 2), here + DRAW_DISTANCE)
    .find((s) => s.loop && s.index !== r.loopedAt);
};

/** The loop whose ring the buggy is on or just coming off, and how far along it is. */
const riding = (r: Race): number | undefined => {
  if (r.loop) return r.loop.arc;
  if (r.loopedAt < 0) return undefined;
  const past = r.z - r.loopedAt * SEGMENT_LENGTH;
  return past < PLAYER_Z ? LOOP_LENGTH + past : undefined;
};

/** Chases the buggy along the track, tipping back with it. */
const chaseCamera = (s: number, x: number): Camera => {
  const behind = s - PLAYER_Z;
  const at = trackAt(behind);
  const pitch = pitchAt(behind);
  const up = upAt(pitch);
  return {
    pitch,
    at: {
      x: trackAt(s).x + x * ROAD_WIDTH,
      y: at.y + up.y * CAMERA_HEIGHT,
      z: at.z + up.z * CAMERA_HEIGHT,
    },
  };
};

const drawLoopRide = (g: CanvasRenderingContext2D, palette: Palette, r: Race, s: number) => {
  const camera = chaseCamera(s, r.x);
  const tan = Math.tan(camera.pitch);
  const horizon = Math.round(HEIGHT / 2 + tan * CAMERA_DEPTH * (HEIGHT / 2));
  const upright = Math.cos(camera.pitch) >= 0;
  drawSky(g, palette, horizon, upright ? 1 : -1);
  if (upright && Math.cos(camera.pitch) > 0.6) drawHorizon(g, palette, skyShift(r), horizon);
  drawFloor(g, LENS, camera, palette);
  drawRing(g, LENS, camera, palette);
};

/** A loop standing ahead on the road, placed by where the road is drawn there. */
const drawLoopAhead = (
  g: CanvasRenderingContext2D,
  palette: Palette,
  r: Race,
  foot: Segment,
  at: Drawn
) => {
  const z = r.z - foot.index * SEGMENT_LENGTH;
  const visible = at.p.scale > 0 && at.seg.index * SEGMENT_LENGTH > r.z;
  const x = visible ? (WIDTH / 2 - at.p.x) / (at.p.scale * (WIDTH / 2)) : r.x * ROAD_WIDTH;
  const camera = { pitch: 0, at: { x, y: cameraY(r) - foot.y, z: z - PLAYER_Z } };
  g.save();
  g.beginPath();
  g.rect(0, 0, WIDTH, at.clip);
  g.clip();
  drawRing(g, LENS, camera, palette);
  g.restore();
};

const GANTRIES = [100, 55, 12];

const drawSigns = (g: CanvasRenderingContext2D, r: Race, d: Drawn) => {
  if (d.seg.checkpoint) drawBanner(g, d.p, "CHECKPOINT", d.clip);
  if (d.seg.finish) drawBanner(g, d.p, "FINISH", d.clip);
  const fork = r.route.forks.find((f) => GANTRIES.includes(f.start - d.seg.index));
  if (fork && d.p.y <= d.clip) drawGantry(g, d.p, fork.labels);
};

const drawStructures = (g: CanvasRenderingContext2D, r: Race, d: Drawn) => {
  const { seg, p, far } = d;
  if (seg.zone === "bridge") drawRails(g, seg.index, seg.width, p, far);
  if (seg.zone !== "tunnel") return;
  drawTunnel(g, seg.index, p, far);
  if (r.route.segments[seg.index - 1]?.zone !== "tunnel") drawPortal(g, p);
};

const drawThings = (g: CanvasRenderingContext2D, sprites: Sprites, r: Race, d: Drawn) => {
  const here = laneAt(r, d.seg.index);
  if (here.other !== undefined && here.preview)
    for (const t of here.preview.things) drawThing(g, sprites, t, d.p, here.other, d.clip, false);
  for (const [n, t] of d.seg.things.entries()) {
    const taken = r.used.has(`${d.seg.index}:${n}`);
    drawThing(g, sprites, t, d.p, here.main, d.clip, taken);
  }
};

/** Sky, road and everything beside it. */
export const drawScene = (g: CanvasRenderingContext2D, sprites: Sprites, r: Race): void => {
  const palette = PALETTES[r.course.theme];
  const onRing = riding(r);
  if (onRing !== undefined) {
    drawLoopRide(g, palette, r, onRing);
    return;
  }
  const horizon = HEIGHT / 2 + 6;
  drawSky(g, palette, horizon, 1);
  g.fillStyle = palette.sun;
  g.fillRect(wrap(250 - Math.round(skyShift(r) * 0.1), WIDTH), 48, 14, 14);
  drawHorizon(g, palette, skyShift(r), horizon);
  const drawn = drawRoad(g, palette, r);
  const foot = loopInView(r);
  const ringAt = foot ? Math.max(0, foot.index + RING_AT - segmentAt(r.route, r.z).index) : -1;
  // Before its segment comes into reach the middle of the ring is too far off to matter.
  const inReach = foot && foot.index * SEGMENT_LENGTH > r.z - LOOP_RADIUS;
  for (let i = drawn.length - 1; i >= 0; i--) {
    const d = drawn[i]!;
    if (i > 0) {
      drawStructures(g, r, d);
      if (d.seg.index * SEGMENT_LENGTH - r.z > TOO_CLOSE) {
        drawSigns(g, r, d);
        drawThings(g, sprites, r, d);
      }
    }
    if (foot && inReach && i === ringAt) drawLoopAhead(g, palette, r, foot, d);
  }
};
