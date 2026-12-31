import type { Race } from "./race.ts";
import type { Fork } from "./route.ts";
import { DT, MAX_SPEED, SEGMENT_LENGTH } from "./rules.ts";

// What the player needs to know about the road ahead.

type Target = { readonly kind: "checkpoint" | "finish"; readonly metres: number };

/** World units in a displayed metre, so distances agree with the 180 km/h (50 m/s) top speed. */
const UNITS_PER_METRE = MAX_SPEED / 50;

const hereIn = (r: Race): number => Math.floor(r.z / SEGMENT_LENGTH);

export const nextTarget = (r: Race): Target => {
  const next = r.route.segments.find((s) => s.index > hereIn(r) && s.checkpoint);
  const index = next?.index ?? r.route.length - 1;
  return {
    kind: next ? "checkpoint" : "finish",
    metres: Math.max(0, Math.round((index * SEGMENT_LENGTH - r.z) / UNITS_PER_METRE)),
  };
};

/** How far ahead a fork or a loop is announced, in segments. */
const FORK_WARNING = 130;
const LOOP_WARNING = 80;

/** The fork about to be reached, if it is close enough to choose for. */
export const forkAhead = (r: Race): Fork | undefined =>
  r.route.forks.find((f) => f.start > hereIn(r) && f.start - hereIn(r) <= FORK_WARNING);

export const loopAhead = (r: Race): boolean =>
  r.route.segments.slice(hereIn(r) + 1, hereIn(r) + LOOP_WARNING).some((s) => s.loop);

/** How far through the course a distance is, 0 to 1. */
export const fraction = (r: Race, z: number): number =>
  Math.min(1, Math.max(0, z / ((r.route.length - 1) * SEGMENT_LENGTH)));

export const elapsedSeconds = (r: Race): number => r.tick * DT;
