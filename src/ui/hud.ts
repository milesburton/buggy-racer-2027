import { fraction, nextTarget } from "../engine/progress.ts";
import { type Race, secondsLeft } from "../engine/race.ts";
import { MAX_SPEED, SEGMENT_LENGTH } from "../engine/rules.ts";
import { FLAG_COLOURS } from "../render/art.ts";
import { HEIGHT, WIDTH } from "../render/scene.ts";
import { text } from "../render/text.ts";

type Hud = {
  readonly best: number;
  readonly message: string;
  readonly flash: boolean;
  readonly autopilot: boolean;
  readonly pauseButton: boolean;
  /** The bar showing how far is left; pointless once the race is over. */
  readonly progress: boolean;
};

const BAR_WIDTH = 120;

/** How far along the course you are, with the checkpoints marked, and what is coming next. */
const drawProgress = (g: CanvasRenderingContext2D, r: Race) => {
  const left = (WIDTH - BAR_WIDTH) / 2;
  const at = (z: number) => left + Math.round(fraction(r, z) * BAR_WIDTH);
  g.fillStyle = "#101018";
  g.fillRect(left - 1, 30, BAR_WIDTH + 3, 4);
  g.fillStyle = "#80808c";
  g.fillRect(left, 31, BAR_WIDTH, 2);
  g.fillStyle = "#f8d028";
  for (const s of r.course.segments)
    if (s.checkpoint) g.fillRect(at(s.index * SEGMENT_LENGTH), 29, 2, 6);
  g.fillStyle = "#f8f8f8";
  g.fillRect(left + BAR_WIDTH, 29, 2, 6);
  g.fillStyle = "#d82828";
  g.fillRect(at(r.z) - 1, 29, 4, 6);
  const next = nextTarget(r);
  text(g, `${next.kind.toUpperCase()} ${next.metres}M`, WIDTH / 2, 37, "#f8f8f8", 1, "centre");
};

const drawNextFlag = (g: CanvasRenderingContext2D, r: Race) => {
  text(g, `FLAGS ${r.flags}   NEXT`, 6, HEIGHT - 9, "#f8f8f8");
  const x = 68;
  g.fillStyle = "#80808c";
  g.fillRect(x, HEIGHT - 11, 1, 9);
  g.fillStyle = FLAG_COLOURS[r.nextColour];
  g.fillRect(x + 1, HEIGHT - 11, 7, 5);
};

const drawSpeed = (g: CanvasRenderingContext2D, r: Race) => {
  const kmh = Math.round((r.speed / MAX_SPEED) * 180);
  text(g, `${String(kmh).padStart(3, " ")} KMH`, WIDTH - 6, HEIGHT - 9, "#f8f8f8", 1, "right");
  g.fillStyle = "#101018";
  g.fillRect(WIDTH - 60, HEIGHT - 16, 54, 4);
  g.fillStyle = r.speed > MAX_SPEED * 0.8 ? "#d82828" : "#48b83c";
  g.fillRect(WIDTH - 59, HEIGHT - 15, Math.round((52 * r.speed) / MAX_SPEED), 2);
};

export const drawHud = (g: CanvasRenderingContext2D, r: Race, hud: Hud): void => {
  text(g, "SCORE", 6, 5, "#f8d028");
  text(g, String(r.score).padStart(7, "0"), 6, 12, "#f8f8f8", 2);
  text(g, "TIME", WIDTH / 2, 3, "#f8d028", 1, "centre");
  const left = secondsLeft(r);
  const colour = left <= 5 && hud.flash ? "#d82828" : "#f8f8f8";
  text(g, String(left).padStart(2, "0"), WIDTH / 2, 10, colour, 3, "centre");
  text(g, "BEST", WIDTH - 6, 5, "#f8d028", 1, "right");
  text(g, String(hud.best).padStart(7, "0"), WIDTH - 6, 12, "#f8f8f8", 2, "right");
  if (hud.progress) drawProgress(g, r);
  g.fillStyle = "rgba(16,16,24,0.55)";
  g.fillRect(0, HEIGHT - 13, 82, 13);
  g.fillRect(WIDTH - 64, HEIGHT - 19, 64, 19);
  drawNextFlag(g, r);
  drawSpeed(g, r);
  if (hud.pauseButton) {
    g.fillStyle = "rgba(16,16,24,0.6)";
    g.fillRect(6, 28, 17, 17);
    g.fillStyle = "#f8f8f8";
    g.fillRect(10, 32, 3, 9);
    g.fillRect(16, 32, 3, 9);
  }
  if (hud.autopilot) text(g, "AUTOPILOT", WIDTH - 6, 28, "#b4b4be", 1, "right");
  if (hud.message) text(g, hud.message, WIDTH / 2, 62, "#f8d028", 2, "centre");
};
