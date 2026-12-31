import type { Controls } from "../engine/race.ts";
import { type Pad, PADS } from "./pads.ts";
import type { Action, Mode } from "./session.ts";

// Turns keys, pads and taps on the picture into driving controls and menu actions.

/** A tap on the picture, as fractions of the picture (0 to 1). */
export type Point = { readonly x: number; readonly y: number };

export const keyName = (key: string): string => (key.length === 1 ? key.toLowerCase() : key);

const either = (keys: ReadonlySet<string>, ...names: string[]) => names.some((n) => keys.has(n));

const steerFor = (left: boolean, right: boolean): -1 | 0 | 1 => {
  if (left === right) return 0;
  return left ? -1 : 1;
};

const KEY_PADS: Readonly<Record<Pad, readonly string[]>> = {
  left: ["ArrowLeft", "a"],
  right: ["ArrowRight", "d"],
  brake: ["ArrowDown", "s"],
  gas: ["ArrowUp", "w"],
};

/** Every pad that is down, whether by finger or by its key: what drives and what lights up. */
export const pressedPads = (keys: ReadonlySet<string>, pads: ReadonlySet<Pad>): ReadonlySet<Pad> =>
  new Set(PADS.filter((pad) => pads.has(pad) || either(keys, ...KEY_PADS[pad])));

export const controlsFrom = (keys: ReadonlySet<string>, pads: ReadonlySet<Pad>): Controls => {
  const down = pressedPads(keys, pads);
  return {
    throttle: down.has("gas"),
    brake: down.has("brake"),
    steer: steerFor(down.has("left"), down.has("right")),
  };
};

/** The pads that stand for some controls, to show the autopilot's hands and feet. */
export const padsFor = (c: Controls): ReadonlySet<Pad> =>
  new Set(
    PADS.filter(
      (pad) => ({ left: c.steer < 0, right: c.steer > 0, brake: c.brake, gas: c.throttle })[pad]
    )
  );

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
  // Driving is for the pedals and wheel: a stray touch on the road does nothing.
  if (mode === "racing") return undefined;
  if (mode === "paused") return "confirm";
  return p.x < 0.5 ? "retry" : "quit";
};
