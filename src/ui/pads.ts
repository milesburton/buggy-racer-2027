import type { Action, Mode } from "./session.ts";

// The cabinet's controls as data: which pads are held, what they and the buttons do. Pure.

export type Pad = "left" | "right" | "brake" | "gas";

export const PADS: readonly Pad[] = ["left", "right", "brake", "gas"];

export const isPad = (name: string | undefined): name is Pad => PADS.some((pad) => pad === name);

/** What each finger, mouse or key press is resting on, by its id; undefined once it slides off. */
export type Presses = ReadonlyMap<number | string, Pad | undefined>;

export const NO_PRESSES: Presses = new Map();

export const press = (presses: Presses, id: number | string, pad: Pad | undefined): Presses =>
  new Map([...presses, [id, pad]]);

export const release = (presses: Presses, id: number | string): Presses =>
  new Map([...presses].filter(([other]) => other !== id));

export const heldPads = (presses: Presses): ReadonlySet<Pad> =>
  new Set([...presses.values()].filter((pad) => pad !== undefined));

/** A pad pressed away from the road works the menus: steer to choose a course, GO to start. */
export const padAction = (pad: Pad, mode: Mode): Action | undefined => {
  if (mode !== "title") return undefined;
  if (pad === "left") return "previous";
  if (pad === "right") return "next";
  return pad === "gas" ? "confirm" : undefined;
};

const DRIVING: Readonly<Record<Pad, string>> = {
  left: "Steer left",
  right: "Steer right",
  brake: "Brake",
  gas: "Go: accelerate",
};

const CHOOSING: Readonly<Record<Pad, string>> = {
  left: "Previous course",
  right: "Next course",
  brake: "Brake",
  gas: "Go: start race",
};

export const padLabel = (pad: Pad, mode: Mode): string =>
  (mode === "title" ? CHOOSING : DRIVING)[pad];

type Lamp = {
  readonly text: string;
  readonly label: string;
  readonly action: Action;
};

/** The lit push-buttons offered on each screen, the main one first. */
export const LAMPS: Readonly<Record<Mode, readonly Lamp[]>> = {
  title: [{ text: "START", label: "Start race", action: "confirm" }],
  racing: [{ text: "PAUSE", label: "Pause", action: "pause" }],
  paused: [
    { text: "RESUME", label: "Resume race", action: "pause" },
    { text: "RESTART", label: "Restart race", action: "retry" },
    { text: "QUIT", label: "Quit to courses", action: "quit" },
  ],
  over: [
    { text: "AGAIN", label: "Race again", action: "retry" },
    { text: "COURSES", label: "Back to courses", action: "quit" },
  ],
};
