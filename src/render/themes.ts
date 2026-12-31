import type { Theme } from "../engine/course.ts";

export type Palette = {
  /** Sky bands, top to horizon. */
  readonly sky: readonly string[];
  readonly sun: string;
  readonly ground: readonly [string, string];
  readonly road: readonly [string, string];
  readonly rumble: readonly [string, string];
  /** Far then near silhouettes on the horizon. */
  readonly hills: readonly [string, string];
  readonly sea: boolean;
};

export const PALETTES: Record<Theme, Palette> = {
  saltpan: {
    sky: ["#3858c8", "#4870d8", "#5888e0", "#70a0e8", "#88b8f0", "#a8d0f0", "#f0d8a0"],
    sun: "#f8e070",
    ground: ["#e0b070", "#d0a060"],
    road: ["#8c7c6c", "#847464"],
    rumble: ["#f8f8f8", "#d82828"],
    hills: ["#a85838", "#c87040"],
    sea: false,
  },
  canyon: {
    sky: ["#482868", "#683878", "#904878", "#b85868", "#e07850", "#f09848", "#f8c060"],
    sun: "#f8f0c0",
    ground: ["#b85838", "#a84c30"],
    road: ["#6c5c58", "#645450"],
    rumble: ["#f8d028", "#482820"],
    hills: ["#682830", "#883830"],
    sea: false,
  },
  coast: {
    sky: ["#2870c0", "#3888d0", "#50a0d8", "#70b8e0", "#98d0e8", "#c0e4f0", "#e8f4f0"],
    sun: "#f8f8d0",
    ground: ["#58a848", "#4c983c"],
    road: ["#747480", "#6c6c78"],
    rumble: ["#f8f8f8", "#2858d8"],
    hills: ["#2860a0", "#3878b0"],
    sea: true,
  },
};
