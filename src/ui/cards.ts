import {
  BRIDGE_BONUS,
  FLAG_POINTS,
  FLAG_RUN_BONUS,
  GATE_COMBO_LIMIT,
  GATE_POINTS,
  JUMP_POINTS,
  KICKER_POINTS,
  LOOP_BONUS,
  SPLASH_POINTS,
  TUNNEL_BONUS,
} from "../engine/rules.ts";
import { FLAG_COLOURS } from "../render/art.ts";
import { lettering } from "./pixels.ts";

// The cards screwed to the cabinet's side panels: how to score, built from the rules. Pure.

type Row = readonly [string, string];

export const POINT_ROWS: readonly Row[] = [
  ["FLAG", `${FLAG_POINTS}`],
  ["GATE", `${GATE_POINTS}-${GATE_POINTS * GATE_COMBO_LIMIT}`],
  ["JUMP", `${JUMP_POINTS}`],
  ["RAMP", `${KICKER_POINTS}`],
  ["SPLASH", `${SPLASH_POINTS}`],
  ["BRIDGE", `${BRIDGE_BONUS}`],
  ["TUNNEL", `${TUNNEL_BONUS}`],
  ["LOOP", `${LOOP_BONUS}`],
];

export const KEY_ROWS: readonly Row[] = [
  ["ARROWS", "DRIVE"],
  ["P", "PAUSE"],
  ["M", "SOUND"],
];

const word = (s: string): string => {
  const { d, width } = lettering(s);
  return `<svg class="word" viewBox="0 0 ${width} 5" width="${width * 2}" height="10" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
};

const rows = (list: readonly Row[]): string =>
  list.map(([a, b]) => `<div class="row">${word(a)}${word(b)}</div>`).join("");

const pennant = (colour: string): string =>
  `<svg viewBox="0 0 8 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#80808c" d="M0 0h1v10h-1z"/><path fill="${colour}" d="M1 0h6v4h-2v1h-4z"/></svg>`;

const heading = (s: string): string => `<div class="heading">${word(s)}</div>`;

export const CARDS = {
  points: {
    label: `Points: ${POINT_ROWS.map(([a, b]) => `${a.toLowerCase()} ${b}`).join(", ")}`,
    html: heading("POINTS") + rows(POINT_ROWS),
  },
  flags: {
    label: `Flags in the order red, yellow, blue, white, green score ${FLAG_RUN_BONUS} more`,
    html:
      heading("FLAG ORDER") +
      `<div class="pennants">${FLAG_COLOURS.map(pennant).join("")}</div>` +
      `<div class="row">${word("ALL 5")}${word(`${FLAG_RUN_BONUS}`)}</div>` +
      `<div class="keys">${rows(KEY_ROWS)}</div>`,
  },
} as const;
