import { LOOP_LENGTH, LOOP_RADIUS } from "../engine/rules.ts";

// True 3D for the loop-the-loop, which the strip-by-strip road cannot draw. Coordinates are local
// to the foot of the loop: x across, y up, z along the road. All pure.

export type Vec = { readonly x: number; readonly y: number; readonly z: number };

/** How far the sides of the ring stand out, so that it reads as a ring from behind. */
const LOOP_SPREAD = 3000;

/** How far the track has tipped back at a distance along it: 0 on the flat, PI at the top. */
export const pitchAt = (s: number): number => (s <= 0 || s >= LOOP_LENGTH ? 0 : s / LOOP_RADIUS);

/** The middle of the track at a distance along it, straight before and after the ring. */
export const trackAt = (s: number): Vec => {
  if (s <= 0) return { x: 0, y: 0, z: s };
  if (s >= LOOP_LENGTH) return { x: 0, y: 0, z: s - LOOP_LENGTH };
  const a = s / LOOP_RADIUS;
  return {
    x: LOOP_SPREAD * Math.sin(a),
    y: LOOP_RADIUS * (1 - Math.cos(a)),
    z: LOOP_RADIUS * Math.sin(a),
  };
};

/** The direction out of the track's driving surface. */
export const upAt = (pitch: number): Vec => ({ x: 0, y: Math.cos(pitch), z: -Math.sin(pitch) });

export type Camera = { readonly at: Vec; readonly pitch: number };

/** A point as the camera sees it: x right, y up, z ahead. */
export const toView = (c: Camera, p: Vec): Vec => {
  const d = { x: p.x - c.at.x, y: p.y - c.at.y, z: p.z - c.at.z };
  const cos = Math.cos(c.pitch);
  const sin = Math.sin(c.pitch);
  return { x: d.x, y: d.y * cos - d.z * sin, z: d.z * cos + d.y * sin };
};

export const NEAR = 150;

const between = (a: Vec, b: Vec, t: number): Vec => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

/** Cuts a view-space polygon down to the part in front of the camera. */
export const clipNear = (points: readonly Vec[]): readonly Vec[] =>
  points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length]!;
    const kept = p.z >= NEAR ? [p] : [];
    const crosses = p.z >= NEAR !== q.z >= NEAR;
    return crosses ? [...kept, between(p, q, (NEAR - p.z) / (q.z - p.z))] : kept;
  });
