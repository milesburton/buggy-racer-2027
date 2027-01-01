import { LOOP_LENGTH, PLAYER_Z, ROAD_WIDTH } from "../engine/rules.ts";
import { type Camera, pitchAt, toView, trackAt, upAt } from "./project3d.ts";

// How a loop is watched. The camera starts behind the buggy, draws back far enough to hold the whole
// ring while the buggy goes round it, and closes in again as it comes off. All pure.

type LoopCamera = Camera & { readonly focal: number };

/** Where to draw the buggy: where its wheels touch, its size and how far it has rolled over. */
export type Pose = {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly roll: number;
};

type Screen = { readonly width: number; readonly height: number; readonly focal: number };

const CAMERA_HEIGHT = 1000;
/** The far camera: level, well back, about half way up the ring. */
const FAR = { y: 2800, z: -15_000, focal: 2.7 };
/** The share of the loop spent drawing back, and the same again closing in. */
const BLEND = 0.12;
const SMALLEST = 0.7;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** An angle brought within half a turn of level. */
const wrapAngle = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

/** 0 for the chasing view, 1 for the view of the whole ring. */
export const drawnBack = (s: number): number => {
  const part = s / LOOP_LENGTH;
  const t = Math.min(1, Math.max(0, Math.min(part, 1 - part) / BLEND));
  return (1 - Math.cos(t * Math.PI)) / 2;
};

/** The camera `s` along a loop, for a buggy `x` road half-widths off its middle. */
export const loopCamera = (s: number, x: number, focal: number): LoopCamera => {
  const behind = s - PLAYER_Z;
  const at = trackAt(behind);
  const pitch = wrapAngle(pitchAt(behind));
  const up = upAt(pitch);
  const t = drawnBack(s);
  return {
    pitch: mix(pitch, 0, t),
    focal: mix(focal, FAR.focal, t),
    at: {
      x: mix(trackAt(s).x + x * ROAD_WIDTH, 0, t),
      y: mix(at.y + up.y * CAMERA_HEIGHT, FAR.y, t),
      z: mix(at.z + up.z * CAMERA_HEIGHT, FAR.z, t),
    },
  };
};

/** The buggy on the ring. `rest` is where its wheels are drawn on an ordinary road. */
export const loopPose = (
  s: number,
  x: number,
  screen: Screen,
  rest: { readonly x: number; readonly y: number }
): Pose => {
  const camera = loopCamera(s, x, screen.focal);
  const on = trackAt(s);
  const seen = toView(camera, { ...on, x: on.x + x * ROAD_WIDTH });
  const scale = camera.focal / Math.max(1, seen.z);
  const t = drawnBack(s);
  return {
    x: mix(rest.x, (screen.width / 2) * (1 + seen.x * scale), t),
    y: mix(rest.y, (screen.height / 2) * (1 - seen.y * scale), t),
    scale: mix(1, SMALLEST, t),
    // Anticlockwise going up the right-hand side, so the wheels stay on the track.
    roll: -wrapAngle(pitchAt(s)) * t,
  };
};
