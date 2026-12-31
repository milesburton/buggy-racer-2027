import type { Race } from "./race.ts";
import { DT, MAX_SPEED, SEGMENT_LENGTH } from "./rules.ts";

// What the player needs to know about the road ahead.

type Target = { readonly kind: "checkpoint" | "finish"; readonly metres: number };

/** World units in a displayed metre, so distances agree with the 180 km/h (50 m/s) top speed. */
const UNITS_PER_METRE = MAX_SPEED / 50;

export const nextTarget = (r: Race): Target => {
  const here = Math.floor(r.z / SEGMENT_LENGTH);
  const next = r.course.segments.find((s) => s.index > here && s.checkpoint);
  const index = next?.index ?? r.course.length - 1;
  return {
    kind: next ? "checkpoint" : "finish",
    metres: Math.max(0, Math.round((index * SEGMENT_LENGTH - r.z) / UNITS_PER_METRE)),
  };
};

/** How far through the course a segment or distance is, 0 to 1. */
export const fraction = (r: Race, z: number): number =>
  Math.min(1, Math.max(0, z / ((r.course.length - 1) * SEGMENT_LENGTH)));

export const elapsedSeconds = (r: Race): number => r.tick * DT;
