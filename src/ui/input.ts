import type { Controls } from "../engine/race.ts";
import type { Action, Mode } from "./session.ts";

// Turns keys and fingers into driving controls and menu actions.

/** A finger on the screen, as fractions of the picture (0 to 1). */
export type Point = { readonly x: number; readonly y: number };

export const keyName = (key: string): string => (key.length === 1 ? key.toLowerCase() : key);

const either = (keys: ReadonlySet<string>, ...names: string[]) => names.some((n) => keys.has(n));

const steerFor = (left: boolean, right: boolean): -1 | 0 | 1 => {
  if (left === right) return 0;
  return left ? -1 : 1;
};

/** The pause button's corner, under the score. */
const inPauseZone = (p: Point): boolean => p.x < 0.15 && p.y < 0.3;

/** Holding drives, the outer thirds steer and a second finger brakes. */
export const controlsFrom = (keys: ReadonlySet<string>, fingers: readonly Point[]): Controls => {
  const [first] = fingers.filter((p) => !inPauseZone(p));
  const brake = either(keys, "ArrowDown", "s") || fingers.length > 1;
  const left = either(keys, "ArrowLeft", "a");
  const right = either(keys, "ArrowRight", "d");
  const touched = first ? steerFor(first.x < 1 / 3, first.x > 2 / 3) : 0;
  return {
    throttle: either(keys, "ArrowUp", "w") || (first !== undefined && !brake),
    brake,
    steer: left || right ? steerFor(left, right) : touched,
  };
};

const COMMON: Readonly<Record<string, Action>> = { Enter: "confirm", " ": "confirm" };

const KEYS: Record<Mode, Readonly<Record<string, Action>>> = {
  title: {
    ...COMMON,
    ArrowLeft: "previous",
    ArrowRight: "next",
    a: "previous",
    d: "next",
    "1": { course: 0 },
    "2": { course: 1 },
    "3": { course: 2 },
  },
  racing: { p: "pause", Escape: "pause" },
  paused: { ...COMMON, p: "pause", Escape: "pause", r: "retry", q: "quit" },
  over: { ...COMMON, r: "retry", Escape: "quit" },
};

export const keyAction = (key: string, mode: Mode): Action | undefined => KEYS[mode][keyName(key)];

export const tapAction = (p: Point, mode: Mode): Action | undefined => {
  if (mode === "title") {
    if (p.x < 0.2) return "previous";
    return p.x > 0.8 ? "next" : "confirm";
  }
  if (mode === "racing") return inPauseZone(p) ? "pause" : undefined;
  if (mode === "paused") return inPauseZone(p) ? "quit" : "confirm";
  return p.x < 0.5 ? "retry" : "quit";
};
