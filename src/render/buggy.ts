import type { Race } from "../engine/race.ts";
import { PLAYER_Z } from "../engine/rules.ts";
import type { Pose } from "./loopcam.ts";
import { CAMERA_DEPTH, HEIGHT, WIDTH } from "./scene.ts";
import type { Sprite } from "./sprites.ts";

/** Ticks of a crash left when a buggy fallen from a loop reaches the ground. */
const LANDED = 66;

const drawSplash = (g: CanvasRenderingContext2D, x: number, y: number, age: number) => {
  g.fillStyle = "#c0e4f0";
  for (let i = 0; i < 18; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const reach = 26 + ((i * 7) % 22);
    const rise = ((i * 11) % 20) + 6;
    g.fillRect(x + side * (reach + (age % 8)), y - rise - (age % 5), 3, 3);
  }
};

/** Standing on the ring, rolled over with the track. */
const drawOnLoop = (g: CanvasRenderingContext2D, buggy: Sprite, pose: Pose) => {
  const bw = Math.round(buggy.width * 2 * pose.scale);
  const bh = Math.round(buggy.height * 2 * pose.scale);
  g.save();
  g.translate(Math.round(pose.x), Math.round(pose.y));
  g.rotate(pose.roll);
  g.drawImage(buggy, -Math.round(bw / 2), -bh, bw, bh);
  g.restore();
};

/** The buggy: bobbing off-road, lifted while airborne, on two wheels, or spinning in a crash. */
export const drawBuggy = (
  g: CanvasRenderingContext2D,
  buggy: Sprite,
  r: Race,
  steer: -1 | 0 | 1,
  flash: boolean,
  pose?: Pose
): void => {
  if (pose) {
    drawOnLoop(g, buggy, pose);
    return;
  }
  const bw = buggy.width * 2;
  const bh = buggy.height * 2;
  const bump = Math.abs(r.x) > 1 && r.speed > 0 ? (r.tick >> 2) % 2 : 0;
  const fall = r.fell ? Math.max(0, r.crashTicks - LANDED) * 3 : 0;
  const lift = Math.round(r.air * (CAMERA_DEPTH / PLAYER_Z) * (HEIGHT / 2)) + fall;
  const bx = WIDTH / 2 + steer * 3;
  const ground = HEIGHT - 12;
  if (r.air > 0) {
    g.fillStyle = "rgba(16,16,24,0.35)";
    g.fillRect(bx - bw / 2 + 4, ground, bw - 8, 3);
  }
  if (r.splashTicks > 0) drawSplash(g, bx, ground, r.splashTicks);
  const crashing = r.crashTicks > 0;
  if (crashing && flash) return;
  g.save();
  // Turns about its middle, so a tumble stays on screen.
  g.translate(bx, ground - bh / 2 - lift - bump - (crashing ? 16 : 0));
  if (crashing) g.rotate(((r.crashTicks % 30) / 30) * Math.PI * 2);
  else if (r.tipTicks > 0) g.rotate(steer >= 0 ? 0.3 : -0.3);
  else g.transform(1, 0, steer * -0.12, 1, 0, 0);
  g.drawImage(buggy, -bw / 2, -bh / 2, bw, bh);
  g.restore();
};
