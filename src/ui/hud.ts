import { forkAhead, fraction, loopAhead, nextTarget } from "../engine/progress.ts";
import { type Race, secondsLeft } from "../engine/race.ts";
import type { Fork } from "../engine/route.ts";
import { LOOP_MIN_SPEED, MAX_SPEED, SEGMENT_LENGTH } from "../engine/rules.ts";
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

/** How far along you are, with forks, loops and checkpoints marked, and what is coming next. */
const drawProgress = (g: CanvasRenderingContext2D, r: Race) => {
  const left = (WIDTH - BAR_WIDTH) / 2;
  const at = (z: number) => left + Math.round(fraction(r, z) * BAR_WIDTH);
  g.fillStyle = "#101018";
  g.fillRect(left - 1, 30, BAR_WIDTH + 3, 4);
  g.fillStyle = "#80808c";
  g.fillRect(left, 31, BAR_WIDTH, 2);
  for (const f of r.route.forks) {
    const from = at(f.start * SEGMENT_LENGTH);
    const width = at(f.end * SEGMENT_LENGTH) - from;
    g.fillStyle = "#48b83c";
    g.fillRect(from, 30, width, 1);
    g.fillRect(from, 33, width, 1);
  }
  for (const s of r.route.segments) {
    if (!s.checkpoint && !s.loop) continue;
    g.fillStyle = s.loop ? "#70e0f8" : "#f8d028";
    g.fillRect(at(s.index * SEGMENT_LENGTH), s.loop ? 28 : 29, 2, s.loop ? 3 : 6);
  }
  g.fillStyle = "#f8f8f8";
  g.fillRect(left + BAR_WIDTH, 29, 2, 6);
  g.fillStyle = "#d82828";
  g.fillRect(at(r.z) - 1, 29, 4, 6);
  const next = nextTarget(r);
  text(g, `${next.kind.toUpperCase()} ${next.metres}M`, WIDTH / 2, 37, "#f8f8f8", 1, "centre");
};

/** The two ways on, either side of the buggy, with the one you are lined up for lit. */
const drawChoice = (g: CanvasRenderingContext2D, fork: Fork) => {
  const panels = [
    { label: `< ${fork.labels[0]}`, x: 60, lit: fork.side === "left" },
    { label: `${fork.labels[1]} >`, x: WIDTH - 124, lit: fork.side === "right" },
  ];
  for (const p of panels) {
    g.fillStyle = p.lit ? "#f8d028" : "rgba(16,16,24,0.7)";
    g.fillRect(p.x, 164, 64, 13);
    text(g, p.label, p.x + 32, 168, p.lit ? "#e8701c" : "#f8f8f8", 1, "centre");
  }
};

const drawWarnings = (g: CanvasRenderingContext2D, r: Race, flash: boolean) => {
  const fork = forkAhead(r);
  if (fork) drawChoice(g, fork);
  else if (loopAhead(r) && !r.loop) {
    const ready = r.speed >= LOOP_MIN_SPEED;
    const label = ready ? "LOOP AHEAD: KEEP IT UP" : "LOOP AHEAD: GO FASTER!";
    g.fillStyle = "rgba(16,16,24,0.75)";
    g.fillRect(WIDTH / 2 - 48, 45, 96, 11);
    if (ready || flash) text(g, label, WIDTH / 2, 48, ready ? "#48b83c" : "#f8d028", 1, "centre");
  }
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
  const looping = r.loop !== null || loopAhead(r);
  const fast = r.speed > MAX_SPEED * 0.8;
  const enough = r.speed >= LOOP_MIN_SPEED;
  g.fillStyle = looping ? (enough ? "#48b83c" : "#d82828") : fast ? "#d82828" : "#48b83c";
  g.fillRect(WIDTH - 59, HEIGHT - 15, Math.round((52 * r.speed) / MAX_SPEED), 2);
  if (looping) {
    // The speed needed to get round.
    g.fillStyle = "#f8d028";
    g.fillRect(WIDTH - 59 + Math.round((52 * LOOP_MIN_SPEED) / MAX_SPEED), HEIGHT - 18, 2, 8);
  }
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
  if (hud.progress) {
    drawProgress(g, r);
    drawWarnings(g, r, hud.flash);
  }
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
  if (hud.message) text(g, hud.message, WIDTH / 2, 66, "#f8d028", 2, "centre");
};
