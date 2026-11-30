import {
  BUGGY,
  CACTUS,
  FLAG,
  FLAG_COLOURS,
  GLYPH_WIDTH,
  glyph,
  PALETTE,
  ROCK,
  SIGN,
  textWidth,
} from './art.ts';
import type { Segment, Thing } from './core/course.ts';
import { type Race, segmentAt, secondsLeft } from './core/race.ts';
import { MAX_SPEED, ROAD_WIDTH, SEGMENT_LENGTH } from './core/rules.ts';

// Classic pseudo-3D: each road segment is projected to a horizontal strip, nearest first, and
// sprites are drawn back to front, scaled by distance. Everything is drawn at 320x200 and scaled
// up without smoothing so the pixels stay crisp.

export const WIDTH = 320;
export const HEIGHT = 200;

const CAMERA_HEIGHT = 1000;
const CAMERA_DEPTH = 1 / Math.tan(((100 / 2) * Math.PI) / 180);
const DRAW_DISTANCE = 160;
/** How far ahead of the camera the buggy sits. */
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
/** Sprite pixels per world unit at scale 1 (sets how big things look against the road). */
const SPRITE_UNITS = 40;

type Sprite = HTMLCanvasElement;

const spriteFrom = (
  rows: readonly string[],
  colourFor: (c: string) => string | undefined,
): Sprite => {
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const g = c.getContext('2d') as CanvasRenderingContext2D;
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const colour = colourFor(ch);
      if (!colour) return;
      g.fillStyle = colour;
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c;
};

const plain = (rows: readonly string[]) => spriteFrom(rows, (c) => PALETTE[c]);

/** Shaded ellipse for boulders, drawn in pixels so it matches the hand-made sprites. */
const boulderRows = (w: number, h: number): string[] =>
  Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const dx = (x + 0.5 - w / 2) / (w / 2);
      const dy = (y + 0.5 - h) / h;
      if (dx * dx + dy * dy > 1) return '.';
      const light = -dx * 0.6 - dy * 0.8;
      return light > 0.75 ? 'S' : light > 0.2 ? 'n' : light > -0.3 ? 'N' : 'K';
    }).join(''),
  );

const logRows = (): string[] => {
  const w = 44;
  return [
    '.' + 'N'.repeat(w - 2) + '.',
    'snnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnns',
    'sNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNnNns',
    'snnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnns',
    '.' + 'N'.repeat(w - 2) + '.',
  ];
};

const treeRows = (): string[] =>
  Array.from({ length: 34 }, (_, y) =>
    Array.from({ length: 22 }, (_, x) => {
      if (y >= 18) return x >= 9 && x <= 12 ? (x === 9 ? 'N' : 'n') : '.';
      const blobs = [
        [11, 7, 8],
        [6, 12, 6],
        [16, 12, 6],
      ];
      const inside = blobs.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
      if (!inside) return '.';
      return (x + y) % 5 === 0 ? 'e' : y < 8 ? 'e' : 'E';
    }).join(''),
  );

export type Sprites = Record<Thing['kind'] | 'buggy', Sprite> & { flags: Sprite[] };

export const loadSprites = (): Sprites => ({
  buggy: plain(BUGGY),
  flag: spriteFrom(FLAG, (c) => (c === 'C' ? FLAG_COLOURS[0] : PALETTE[c])),
  flags: FLAG_COLOURS.map((colour) => spriteFrom(FLAG, (c) => (c === 'C' ? colour : PALETTE[c]))),
  rock: plain(ROCK),
  log: plain(logRows()),
  boulder: plain(boulderRows(22, 18)),
  tree: plain(treeRows()),
  cactus: plain(CACTUS),
  sign: plain(SIGN),
});

/** How wide each thing is in the world, relative to its sprite's pixel width. */
const worldWidth = (t: Thing): number => t.halfWidth * 2 * ROAD_WIDTH;

// ---- text ----

export const text = (
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  colour: string,
  scale = 1,
  align: 'left' | 'centre' | 'right' = 'left',
): void => {
  const w = textWidth(s, scale);
  const left = align === 'left' ? x : align === 'centre' ? Math.round(x - w / 2) : x - w;
  for (const pass of [0, 1]) {
    g.fillStyle = pass === 0 ? '#101018' : colour;
    const off = pass === 0 ? scale : 0;
    [...s].forEach((c, i) =>
      glyph(c).forEach((row, gy) =>
        [...row].forEach((on, gx) => {
          if (on === '#')
            g.fillRect(
              left + (i * (GLYPH_WIDTH + 1) + gx) * scale + off,
              y + gy * scale + off,
              scale,
              scale,
            );
        }),
      ),
    );
  }
};

// ---- scene ----

const SKY = ['#3858c8', '#4870d8', '#5888e0', '#70a0e8', '#88b8f0', '#a8d0f0', '#f0d8a0'];

const drawSky = (g: CanvasRenderingContext2D, curveShift: number, horizon: number) => {
  const band = Math.ceil(horizon / SKY.length);
  SKY.forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, i * band, WIDTH, band);
  });
  g.fillStyle = '#f8e070';
  g.fillRect(250 - (Math.round(curveShift * 0.1) % WIDTH), 22, 14, 14);
  // Two rows of mesas, the far row moving slower as the road bends.
  const mesas = (shift: number, colour: string, base: number, tall: number) => {
    g.fillStyle = colour;
    for (let i = -1; i < 7; i++) {
      const x = ((((i * 61 - shift) % 427) + 427) % 427) - 60;
      const h = tall + ((i * 37) % 13);
      g.fillRect(x, base - h, 34 + ((i * 13) % 20), h);
      g.fillRect(x + 6, base - h - 4, 20, 4);
    }
  };
  mesas(curveShift * 0.15, '#a85838', horizon, 18);
  mesas(curveShift * 0.3, '#c87040', horizon, 9);
};

type Projected = { x: number; y: number; w: number; scale: number };

const project = (
  wx: number,
  wy: number,
  wz: number,
  camX: number,
  camY: number,
  camZ: number,
): Projected => {
  const scale = CAMERA_DEPTH / Math.max(1, wz - camZ);
  return {
    x: Math.round(WIDTH / 2 + scale * (wx - camX) * (WIDTH / 2)),
    y: Math.round(HEIGHT / 2 - scale * (wy - camY) * (HEIGHT / 2)),
    w: Math.round(scale * ROAD_WIDTH * (WIDTH / 2)),
    scale,
  };
};

const quad = (
  g: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  w1: number,
  x2: number,
  y2: number,
  w2: number,
  colour: string,
) => {
  g.fillStyle = colour;
  g.beginPath();
  g.moveTo(x1 - w1, y1);
  g.lineTo(x2 - w2, y2);
  g.lineTo(x2 + w2, y2);
  g.lineTo(x1 + w1, y1);
  g.closePath();
  g.fill();
};

const drawSegment = (g: CanvasRenderingContext2D, s: Segment, p1: Projected, p2: Projected) => {
  const light = Math.floor(s.index / 3) % 2 === 0;
  g.fillStyle = light ? '#e0b070' : '#d0a060';
  g.fillRect(0, p2.y, WIDTH, p1.y - p2.y);
  const rumble1 = p1.w / 7;
  const rumble2 = p2.w / 7;
  quad(g, p1.x, p1.y, p1.w + rumble1, p2.x, p2.y, p2.w + rumble2, light ? '#f8f8f8' : '#d82828');
  quad(g, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, light ? '#8c7c6c' : '#847464');
  if (light) {
    for (const lane of [-1 / 3, 1 / 3]) {
      const lw1 = p1.w / 40;
      const lw2 = p2.w / 40;
      quad(g, p1.x + lane * p1.w, p1.y, lw1, p2.x + lane * p2.w, p2.y, lw2, '#f0e0c0');
    }
  }
  if (s.checkpoint || s.finish) {
    const chequer = s.finish;
    const cells = 16;
    for (let i = 0; i < cells; i++) {
      const a = -1 + (2 * i) / cells;
      const b = -1 + (2 * (i + 1)) / cells;
      g.fillStyle = chequer ? (i % 2 === 0 ? '#101018' : '#f8f8f8') : '#f8d028';
      g.beginPath();
      g.moveTo(p1.x + a * p1.w, p1.y);
      g.lineTo(p2.x + a * p2.w, p2.y);
      g.lineTo(p2.x + b * p2.w, p2.y);
      g.lineTo(p1.x + b * p1.w, p1.y);
      g.fill();
    }
  }
};

const drawSprite = (
  g: CanvasRenderingContext2D,
  sprite: Sprite,
  worldW: number,
  p: Projected,
  offsetX: number,
  clipY: number,
) => {
  const w = Math.max(1, Math.round(p.scale * worldW * (WIDTH / 2)));
  const h = Math.max(1, Math.round((w * sprite.height) / sprite.width));
  const x = Math.round(p.x + p.scale * offsetX * (WIDTH / 2) - w / 2);
  const y = p.y - h;
  const visible = Math.min(h, clipY - y);
  if (visible <= 0) return;
  const srcH = (sprite.height * visible) / h;
  g.drawImage(sprite, 0, 0, sprite.width, srcH, x, y, w, visible);
};

const drawBanner = (g: CanvasRenderingContext2D, p: Projected, label: string, clipY: number) => {
  const postW = Math.max(1, Math.round(p.w / 30));
  const postH = Math.round(p.w * 0.9);
  const top = p.y - postH;
  if (top >= clipY) return;
  g.fillStyle = '#80808c';
  g.fillRect(p.x - p.w * 1.1 - postW, top, postW, Math.min(postH, clipY - top));
  g.fillRect(p.x + p.w * 1.1, top, postW, Math.min(postH, clipY - top));
  const bannerH = Math.max(2, Math.round(p.w / 7));
  g.fillStyle = label === 'FINISH' ? '#101018' : '#d82828';
  g.fillRect(p.x - p.w * 1.1, top, p.w * 2.2 + postW, bannerH);
  const scale = Math.max(1, Math.floor(bannerH / 7));
  if (bannerH >= 7)
    text(g, label, p.x, top + Math.round((bannerH - 5 * scale) / 2), '#f8f8f8', scale, 'centre');
};

// ---- the whole frame ----

/** The mesas drift as the road bends: the sum of the bends driven so far, plus where you are. */
const skyShift = (r: Race): number => {
  let total = 0;
  const upTo = segmentAt(r.course, r.z).index;
  for (let i = 0; i < upTo; i++) total += r.course.segments[i].curve;
  return total * 2 + r.x * 30;
};

export type Hud = { best: number; message: string; flash: boolean };

const interpolate = (a: number, b: number, t: number) => a + (b - a) * t;

export const drawRace = (
  g: CanvasRenderingContext2D,
  sprites: Sprites,
  r: Race,
  steer: -1 | 0 | 1,
  hud: Hud,
): void => {
  const course = r.course;
  const segs = course.segments;
  const base = segmentAt(course, r.z);
  const percent = (r.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSeg = segmentAt(course, r.z + PLAYER_Z);
  const nextY = segs[Math.min(segs.length - 1, playerSeg.index + 1)].y;
  const playerY = interpolate(
    playerSeg.y,
    nextY,
    ((r.z + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH,
  );
  const camY = playerY + CAMERA_HEIGHT;
  const camX = r.x * ROAD_WIDTH;

  drawSky(g, skyShift(r), HEIGHT / 2 + 6);

  let clip = HEIGHT;
  let x = 0;
  let dx = -(base.curve * percent);
  const drawn: { seg: Segment; p: Projected; clip: number }[] = [];
  for (let n = 0; n < DRAW_DISTANCE && base.index + n < segs.length - 1; n++) {
    const seg = segs[base.index + n];
    const next = segs[base.index + n + 1];
    const z1 = seg.index * SEGMENT_LENGTH;
    // Bends shift each strip sideways by the curve built up so far (x) and in this strip (dx).
    const p1 = project(0, seg.y, z1, camX - x, camY, r.z);
    const p2 = project(0, next.y, z1 + SEGMENT_LENGTH, camX - x - dx, camY, r.z);
    x += dx;
    dx += seg.curve;
    const behind = z1 - r.z <= 0;
    if (behind || p2.y >= p1.y || p2.y >= clip) {
      drawn.push({ seg, p: p1, clip });
      continue;
    }
    drawSegment(g, seg, p1, p2);
    drawn.push({ seg, p: p1, clip });
    clip = p2.y;
  }

  for (let i = drawn.length - 1; i > 0; i--) {
    const { seg, p, clip: c } = drawn[i];
    if (seg.checkpoint) drawBanner(g, p, 'CHECKPOINT', c);
    if (seg.finish) drawBanner(g, p, 'FINISH', c);
    const used = (n: number) => r.used.has(`${seg.index}:${n}`);
    seg.things.forEach((t, n) => {
      if (t.kind === 'flag' && used(n)) return;
      const sprite = t.kind === 'flag' ? sprites.flags[t.colour ?? 0] : sprites[t.kind];
      const tall =
        t.kind === 'tree' || t.kind === 'cactus' || t.kind === 'sign' || t.kind === 'flag';
      const w = tall ? (sprite.width * ROAD_WIDTH) / SPRITE_UNITS : worldWidth(t);
      drawSprite(g, sprite, w, p, t.x * ROAD_WIDTH, c);
    });
  }

  // The buggy: bobbing off-road, lifted while airborne, leaning on two wheels, spinning in a crash.
  const buggy = sprites.buggy;
  const scale = 2;
  const bw = buggy.width * scale;
  const bh = buggy.height * scale;
  const bump = Math.abs(r.x) > 1 && r.speed > 0 ? (r.tick >> 2) % 2 : 0;
  const lift = Math.round(r.air * (CAMERA_DEPTH / PLAYER_Z) * (HEIGHT / 2));
  const bx = WIDTH / 2 + steer * 3;
  const by = HEIGHT - 10 - bh - lift - bump;
  g.save();
  g.translate(bx, by + bh);
  if (r.crashTicks > 0) g.rotate(((r.crashTicks % 20) / 20) * Math.PI * 2);
  else if (r.tipTicks > 0) g.rotate(steer >= 0 ? 0.28 : -0.28);
  else g.transform(1, 0, steer * -0.12, 1, 0, 0);
  if (!(r.crashTicks > 0 && hud.flash)) g.drawImage(buggy, -bw / 2, -bh, bw, bh);
  g.restore();
  g.fillStyle = 'rgba(16,16,24,0.35)';
  if (r.air > 0) g.fillRect(bx - bw / 2 + 4, HEIGHT - 12, bw - 8, 3);

  drawHud(g, r, hud);
};

const drawHud = (g: CanvasRenderingContext2D, r: Race, hud: Hud) => {
  text(g, 'SCORE', 6, 5, '#f8d028');
  text(g, String(r.score).padStart(7, '0'), 6, 12, '#f8f8f8', 2);
  text(g, 'TIME', WIDTH / 2, 5, '#f8d028', 1, 'centre');
  const left = secondsLeft(r);
  text(
    g,
    String(left).padStart(2, '0'),
    WIDTH / 2,
    12,
    left <= 5 && hud.flash ? '#d82828' : '#f8f8f8',
    3,
    'centre',
  );
  text(g, 'BEST', WIDTH - 6, 5, '#f8d028', 1, 'right');
  text(g, String(Math.max(hud.best, 0)).padStart(7, '0'), WIDTH - 6, 12, '#f8f8f8', 2, 'right');
  text(g, `FLAGS ${r.flags}`, 6, HEIGHT - 9, '#f8f8f8');
  const kmh = Math.round((r.speed / MAX_SPEED) * 180);
  text(g, `${String(kmh).padStart(3, ' ')} KMH`, WIDTH - 6, HEIGHT - 9, '#f8f8f8', 1, 'right');
  g.fillStyle = '#101018';
  g.fillRect(WIDTH - 60, HEIGHT - 16, 54, 4);
  g.fillStyle = r.speed > MAX_SPEED * 0.8 ? '#d82828' : '#48b83c';
  g.fillRect(WIDTH - 59, HEIGHT - 15, Math.round((52 * r.speed) / MAX_SPEED), 2);
  if (hud.message) text(g, hud.message, WIDTH / 2, 62, '#f8d028', 2, 'centre');
};
