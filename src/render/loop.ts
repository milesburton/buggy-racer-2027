import { LOOP_LENGTH } from "../engine/rules.ts";
import { type Camera, clipNear, toView, trackAt, upAt, pitchAt, type Vec } from "./project3d.ts";
import type { Palette } from "./themes.ts";

const DECK = 1100;
const ROAD = 2000;
/** How far before and after the ring the road narrows to the width of its deck. */
const TAPER = 900;
const STEPS = 48;

type Face = { readonly points: readonly Vec[]; readonly colour: string; readonly depth: number };

type Lens = { readonly width: number; readonly height: number; readonly focal: number };

const face = (camera: Camera, colour: string, points: readonly Vec[]): Face => {
  const seen = points.map((p) => toView(camera, p));
  return {
    colour,
    points: clipNear(seen),
    depth: seen.reduce((sum, p) => sum + p.z, 0) / seen.length,
  };
};

const paint = (g: CanvasRenderingContext2D, lens: Lens, faces: readonly Face[]) => {
  for (const f of faces.toSorted((a, b) => b.depth - a.depth)) {
    if (f.points.length < 3) continue;
    g.fillStyle = f.colour;
    g.beginPath();
    for (const p of f.points) {
      const scale = lens.focal / p.z;
      g.lineTo(
        lens.width / 2 + p.x * scale * (lens.width / 2),
        lens.height / 2 - p.y * scale * (lens.height / 2)
      );
    }
    g.closePath();
    g.fill();
  }
};

const halfAt = (s: number): number => {
  const outside = Math.max(-s, s - LOOP_LENGTH, 0);
  return DECK + (ROAD - DECK) * Math.min(1, outside / TAPER);
};

const across = (s: number, from: number, to: number): readonly [Vec, Vec] => {
  const c = trackAt(s);
  return [
    { ...c, x: c.x + from },
    { ...c, x: c.x + to },
  ];
};

/** One slice of track: the deck (or the steel under it) and its two painted rims. */
const slice = (camera: Camera, palette: Palette, n: number, a: number, b: number): Face[] => {
  const tone = n % 2 === 0 ? 0 : 1;
  const [wa, wb] = [halfAt(a), halfAt(b)];
  const [al, ar] = across(a, -wa, wa);
  const [bl, br] = across(b, -wb, wb);
  const up = upAt(pitchAt((a + b) / 2));
  const fromTop = (camera.at.y - al.y) * up.y + (camera.at.z - al.z) * up.z > 0;
  const under = tone === 0 ? "#586478" : "#404a5c";
  const deck = face(camera, fromTop ? palette.road[tone] : under, [al, ar, br, bl]);
  const rim = (from: number, to: number) => {
    const [p, q] = across(a, from * wa, to * wa);
    const [r, s] = across(b, from * wb, to * wb);
    // Drawn just in front of its deck so it always shows.
    const f = face(camera, palette.rumble[tone], [p, q, s, r]);
    return { ...f, depth: deck.depth - 1 };
  };
  return [deck, rim(-1.14, -0.94), rim(0.94, 1.14)];
};

/** Steel legs holding up the sides and the crown of the ring. */
const legs = (camera: Camera): Face[] =>
  [0.25, 0.5, 0.75].flatMap((part) => {
    const c = trackAt(LOOP_LENGTH * part);
    return [-1, 1].map((side) => {
      const x = c.x + side * (DECK + 260);
      return face(camera, "#80808c", [
        { x: x - 90, y: 0, z: c.z },
        { x: x + 90, y: 0, z: c.z },
        { x: x + 90, y: c.y, z: c.z },
        { x: x - 90, y: c.y, z: c.z },
      ]);
    });
  });

const ring = (camera: Camera, palette: Palette): Face[] => {
  const step = LOOP_LENGTH / STEPS;
  const lead = Math.ceil(TAPER / step);
  const track = Array.from({ length: STEPS + lead * 2 }, (_, i) => i - lead).flatMap((n) =>
    slice(camera, palette, n, n * step, (n + 1) * step)
  );
  return [...track, ...legs(camera)];
};

export const drawRing = (
  g: CanvasRenderingContext2D,
  lens: Lens,
  camera: Camera,
  palette: Palette
): void => paint(g, lens, ring(camera, palette));

/** The flat world below, drawn in 3D so that it can swing overhead. */
export const drawFloor = (
  g: CanvasRenderingContext2D,
  lens: Lens,
  camera: Camera,
  palette: Palette
): void => {
  const length = 1200;
  const flat = (colour: string, x1: number, x2: number, z: number) =>
    face(camera, colour, [
      { x: x1, y: 0, z },
      { x: x2, y: 0, z },
      { x: x2, y: 0, z: z + length },
      { x: x1, y: 0, z: z + length },
    ]);
  const rows = Array.from({ length: 60 }, (_, i) => i - 30);
  paint(
    g,
    lens,
    rows.flatMap((n) => {
      const tone = Math.abs(n) % 2 === 0 ? 0 : 1;
      const z = n * length;
      const ground = flat(palette.ground[tone], -40_000, 40_000, z);
      // The road runs up to the ring and away from it, but not across its middle.
      if (Math.abs(z + length / 2) < 2400) return [ground];
      const top = ground.depth - 1;
      return [
        ground,
        { ...flat(palette.rumble[tone], -ROAD * 1.14, ROAD * 1.14, z), depth: top },
        { ...flat(palette.road[tone], -ROAD, ROAD, z), depth: top - 1 },
      ];
    })
  );
};
