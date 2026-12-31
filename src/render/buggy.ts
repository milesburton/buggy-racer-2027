import type { Race } from "../engine/race.ts";
import { CAMERA_DEPTH, HEIGHT, PLAYER_Z, WIDTH } from "./scene.ts";
import type { Sprite } from "./sprites.ts";

/** The buggy: bobbing off-road, lifted while airborne, on two wheels, or spinning in a crash. */
export const drawBuggy = (
  g: CanvasRenderingContext2D,
  buggy: Sprite,
  r: Race,
  steer: -1 | 0 | 1,
  flash: boolean
): void => {
  const bw = buggy.width * 2;
  const bh = buggy.height * 2;
  const bump = Math.abs(r.x) > 1 && r.speed > 0 ? (r.tick >> 2) % 2 : 0;
  const lift = Math.round(r.air * (CAMERA_DEPTH / PLAYER_Z) * (HEIGHT / 2));
  const bx = WIDTH / 2 + steer * 3;
  const ground = HEIGHT - 12;
  if (r.air > 0) {
    g.fillStyle = "rgba(16,16,24,0.35)";
    g.fillRect(bx - bw / 2 + 4, ground, bw - 8, 3);
  }
  const crashing = r.crashTicks > 0;
  if (crashing && flash) return;
  g.save();
  // Turns about its middle, so a tumble stays on screen.
  g.translate(bx, ground - bh / 2 - lift - bump - (crashing ? 16 : 0));
  if (crashing) g.rotate(((r.crashTicks % 30) / 30) * Math.PI * 2);
  else if (r.tipTicks > 0) g.rotate(steer >= 0 ? 0.28 : -0.28);
  else g.transform(1, 0, steer * -0.12, 1, 0, 0);
  g.drawImage(buggy, -bw / 2, -bh / 2, bw, bh);
  g.restore();
};
