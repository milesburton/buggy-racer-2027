import { elapsedSeconds } from "../engine/progress.ts";
import { HEIGHT, WIDTH } from "../render/scene.ts";
import { text } from "../render/text.ts";
import { courseOf, type Session } from "./session.ts";

const MID = WIDTH / 2;

const panel = (g: CanvasRenderingContext2D, top: number, height: number) => {
  g.fillStyle = "rgba(16,16,24,0.78)";
  g.fillRect(0, top, WIDTH, height);
};

const line = (g: CanvasRenderingContext2D, s: string, y: number, colour = "#f8f8f8", scale = 1) =>
  text(g, s, MID, y, colour, scale, "centre");

const drawTitle = (g: CanvasRenderingContext2D, s: Session, flash: boolean, touch: boolean) => {
  panel(g, 0, HEIGHT);
  line(g, "BUGGY RACER", 10, "#f8d028", 4);
  line(g, "2027", 36, "#e8701c", 4);
  const course = courseOf(s);
  line(g, `< ${course.name.toUpperCase()} >`, 70, "#f8f8f8", 2);
  line(g, `COURSE ${s.selected + 1} OF ${s.courses.length}`, 84, "#b4b4be");
  const best = s.best[course.id] ?? 0;
  line(g, best > 0 ? `BEST ${best}` : "NOT RACED YET", 94, "#f8d028");
  if (flash) line(g, touch ? "TAP TO RACE" : "PRESS ENTER TO RACE", 112);
  line(g, "GRAB FLAGS, JUMP LOGS, BEAT THE CLOCK", 132, "#48b83c");
  if (touch) {
    line(g, "TAP THE SIDE EDGES TO CHANGE COURSE", 150, "#b4b4be");
    line(g, "HOLD TO DRIVE, LEFT AND RIGHT STEER", 160, "#b4b4be");
    line(g, "TWO FINGERS BRAKE, TOP LEFT PAUSES", 170, "#b4b4be");
  } else {
    line(g, "LEFT/RIGHT OR 1-3: CHOOSE COURSE", 150, "#b4b4be");
    line(g, "ARROWS OR WASD: DRIVE AND BRAKE", 160, "#b4b4be");
    line(g, "P: PAUSE   M: SOUND", 170, "#b4b4be");
  }
};

const drawPaused = (g: CanvasRenderingContext2D, touch: boolean) => {
  panel(g, 56, 80);
  line(g, "PAUSED", 66, "#f8d028", 4);
  if (touch) {
    line(g, "TAP TO CARRY ON", 100);
    line(g, "TAP TOP LEFT TO QUIT", 112, "#b4b4be");
  } else {
    line(g, "P OR ENTER TO CARRY ON", 100);
    line(g, "R: RESTART   Q: QUIT", 112, "#b4b4be");
  }
};

const drawResult = (g: CanvasRenderingContext2D, s: Session, touch: boolean) => {
  panel(g, 44, 112);
  const won = s.race.outcome === "finished";
  line(g, won ? "FINISHED!" : "TIME UP", 50, won ? "#48b83c" : "#d82828", 4);
  line(g, courseOf(s).name.toUpperCase(), 76, "#b4b4be");
  line(g, `SCORE ${s.race.score}`, 87, "#f8f8f8", 2);
  const seconds = elapsedSeconds(s.race).toFixed(1);
  line(g, `TIME ${seconds}S   FLAGS ${s.race.flags}`, 102, "#f8d028");
  if (s.autopilot) line(g, "AUTOPILOT: SCORE NOT KEPT", 113, "#b4b4be");
  else if (s.newBest) line(g, "NEW BEST!", 113, "#e8701c");
  else line(g, `BEST ${s.best[courseOf(s).id] ?? 0}`, 113, "#b4b4be");
  if (touch) {
    line(g, "TAP LEFT: RACE AGAIN", 130);
    line(g, "TAP RIGHT: COURSES", 140);
  } else {
    line(g, "R: RACE AGAIN", 130);
    line(g, "ENTER: COURSES", 140);
  }
};

/** Whatever lies over the road for the current mode. */
export const drawScreen = (
  g: CanvasRenderingContext2D,
  s: Session,
  flash: boolean,
  touch: boolean
): void => {
  if (s.mode === "title") drawTitle(g, s, flash, touch);
  if (s.mode === "paused") drawPaused(g, touch);
  if (s.mode === "over") drawResult(g, s, touch);
};
