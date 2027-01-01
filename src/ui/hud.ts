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
  /** The bar showing how far is left; pointless once the race is over. */
  readonly progress: boolean;
  /** Double the small lettering, for a narrow picture. */
  readonly compact: boolean;
};

const BAR_WIDTH = 120;

/** How far along you are, with forks, loops and checkpoints marked, and what is coming next. */
const drawProgress = (g: CanvasRenderingContext2D, r: Race, size: number) => {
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
  text(g, `${next.kind.toUpperCase()} ${next.metres}M`, WIDTH / 2, 37, "#f8f8f8", size, "centre");
};

/** The two ways on, either side of the buggy, with the one you are lined up for lit. */
const drawChoice = (g: CanvasRenderingContext2D, fork: Fork, size: number) => {
  const width = size === 1 ? 64 : 88;
  const panels = [
    { label: `< ${fork.labels[0]}`, x: 124 - width, lit: fork.side === "left" },
    { label: `${fork.labels[1]} >`, x: WIDTH - 124, lit: fork.side === "right" },
  ];
  const top = size === 1 ? 164 : 150;
  for (const p of panels) {
    g.fillStyle = p.lit ? "#f8d028" : "rgba(16,16,24,0.7)";
    g.fillRect(p.x, top, width, 5 * size + 8);
    const colour = p.lit ? "#e8701c" : "#f8f8f8";
    text(g, p.label, p.x + width / 2, top + 4, colour, size, "centre");
  }
};

const drawWarnings = (g: CanvasRenderingContext2D, r: Race, flash: boolean, size: number) => {
  const fork = forkAhead(r);
  if (fork) drawChoice(g, fork, size);
  else if (loopAhead(r) && !r.loop) {
    const ready = r.speed >= LOOP_MIN_SPEED;
    const long = ready ? "LOOP AHEAD: KEEP IT UP" : "LOOP AHEAD: GO FASTER!";
    const label = size === 1 ? long : ready ? "LOOP: KEEP UP!" : "LOOP: FASTER!";
    const width = size === 1 ? 96 : 128;
    const top = size === 1 ? 45 : 50;
    g.fillStyle = "rgba(16,16,24,0.75)";
    g.fillRect((WIDTH - width) / 2, top, width, 5 * size + 6);
    const colour = ready ? "#48b83c" : "#f8d028";
    if (ready || flash) text(g, label, WIDTH / 2, top + 3, colour, size, "centre");
  }
};

const drawNextFlag = (g: CanvasRenderingContext2D, r: Race, size: number) => {
  const label = size === 1 ? `FLAGS ${r.flags}   NEXT` : `FLAG ${r.flags}`;
  const y = HEIGHT - 4 - 5 * size;
  text(g, label, 6, y, "#f8f8f8", size);
  const x = size === 1 ? 68 : 72;
  g.fillStyle = "#80808c";
  g.fillRect(x, y - 2, size, 5 * size + 4);
  g.fillStyle = FLAG_COLOURS[r.nextColour];
  g.fillRect(x + size, y - 2, 7 * size, 5 * size);
};

const drawSpeed = (g: CanvasRenderingContext2D, r: Race, size: number) => {
  const kmh = Math.round((r.speed / MAX_SPEED) * 180);
  const y = HEIGHT - 4 - 5 * size;
  text(g, `${String(kmh).padStart(3, " ")} KMH`, WIDTH - 6, y, "#f8f8f8", size, "right");
  const bar = y - 7;
  g.fillStyle = "#101018";
  g.fillRect(WIDTH - 60, bar, 54, 4);
  const looping = r.loop !== null || loopAhead(r);
  const fast = r.speed > MAX_SPEED * 0.8;
  const enough = r.speed >= LOOP_MIN_SPEED;
  g.fillStyle = looping ? (enough ? "#48b83c" : "#d82828") : fast ? "#d82828" : "#48b83c";
  g.fillRect(WIDTH - 59, bar + 1, Math.round((52 * r.speed) / MAX_SPEED), 2);
  if (looping) {
    // The speed needed to get round.
    g.fillStyle = "#f8d028";
    g.fillRect(WIDTH - 59 + Math.round((52 * LOOP_MIN_SPEED) / MAX_SPEED), bar - 2, 2, 8);
  }
};

export const drawHud = (g: CanvasRenderingContext2D, r: Race, hud: Hud): void => {
  const size = hud.compact ? 2 : 1;
  text(g, "SCORE", 6, 5, "#f8d028");
  text(g, String(r.score).padStart(7, "0"), 6, 12, "#f8f8f8", 2);
  text(g, "TIME", WIDTH / 2, 3, "#f8d028", 1, "centre");
  const left = secondsLeft(r);
  const colour = left <= 5 && hud.flash ? "#d82828" : "#f8f8f8";
  text(g, String(left).padStart(2, "0"), WIDTH / 2, 10, colour, 3, "centre");
  text(g, "BEST", WIDTH - 6, 5, "#f8d028", 1, "right");
  text(g, String(hud.best).padStart(7, "0"), WIDTH - 6, 12, "#f8f8f8", 2, "right");
  if (hud.progress) {
    drawProgress(g, r, size);
    drawWarnings(g, r, hud.flash, size);
  }
  g.fillStyle = "rgba(16,16,24,0.55)";
  g.fillRect(0, HEIGHT - 8 - 5 * size, size === 1 ? 82 : 92, 8 + 5 * size);
  g.fillRect(WIDTH - 64, HEIGHT - 14 - 5 * size, 64, 14 + 5 * size);
  drawNextFlag(g, r, size);
  drawSpeed(g, r, size);
  if (hud.autopilot && !hud.compact) text(g, "AUTOPILOT", WIDTH - 6, 28, "#b4b4be", 1, "right");
  if (hud.message) text(g, hud.message, WIDTH / 2, 70, "#f8d028", 2, "centre");
};
