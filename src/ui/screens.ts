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
  if (flash) line(g, touch ? "PRESS START TO RACE" : "PRESS ENTER TO RACE", 112);
  line(g, "GRAB FLAGS, JUMP LOGS, BEAT THE CLOCK", 132, "#48b83c");
  if (touch) {
    line(g, "STEER TO CHOOSE A COURSE", 150, "#b4b4be");
    line(g, "HOLD GO TO DRIVE, STOP TO BRAKE", 160, "#b4b4be");
    line(g, "< AND > STEER", 170, "#b4b4be");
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
    line(g, "RESUME TO CARRY ON", 100);
    line(g, "OR RESTART, OR QUIT", 112, "#b4b4be");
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
    line(g, "AGAIN: ONE MORE GO", 130);
    line(g, "COURSES: PICK ANOTHER", 140);
  } else {
    line(g, "R: RACE AGAIN", 130);
    line(g, "ENTER: COURSES", 140);
  }
};

/** For narrow pictures: fewer words, all at double size or more. */
const drawSmallTitle = (
  g: CanvasRenderingContext2D,
  s: Session,
  flash: boolean,
  touch: boolean
) => {
  panel(g, 0, HEIGHT);
  line(g, "BUGGY RACER", 10, "#f8d028", 4);
  line(g, "2027", 36, "#e8701c", 4);
  const course = courseOf(s);
  line(g, `< ${course.name.toUpperCase()} >`, 72, "#f8f8f8", 3);
  const best = s.best[course.id] ?? 0;
  line(g, best > 0 ? `BEST ${best}` : "NOT RACED YET", 98, "#f8d028", 2);
  if (flash) line(g, touch ? "PRESS START" : "PRESS ENTER", 122, "#f8f8f8", 3);
  line(g, touch ? "STEER: PICK COURSE" : "ARROWS: PICK, DRIVE", 152, "#b4b4be", 2);
  line(g, touch ? "HOLD GO TO DRIVE" : "P: PAUSE  M: SOUND", 168, "#b4b4be", 2);
};

const drawSmallPaused = (g: CanvasRenderingContext2D, touch: boolean) => {
  panel(g, 52, 92);
  line(g, "PAUSED", 62, "#f8d028", 5);
  line(g, touch ? "RESUME, RESTART" : "P: CARRY ON", 100, "#f8f8f8", 2);
  line(g, touch ? "OR QUIT" : "R: RESTART  Q: QUIT", 118, "#b4b4be", 2);
};

const drawSmallResult = (g: CanvasRenderingContext2D, s: Session, touch: boolean) => {
  panel(g, 40, 120);
  const won = s.race.outcome === "finished";
  line(g, won ? "FINISHED!" : "TIME UP", 46, won ? "#48b83c" : "#d82828", 4);
  line(g, `SCORE ${s.race.score}`, 74, "#f8f8f8", 3);
  line(g, `FLAGS ${s.race.flags}`, 96, "#f8d028", 2);
  const best = s.newBest ? "NEW BEST!" : `BEST ${s.best[courseOf(s).id] ?? 0}`;
  line(g, s.autopilot ? "AUTOPILOT RUN" : best, 112, "#e8701c", 2);
  line(g, touch ? "AGAIN OR COURSES" : "R: AGAIN", 132, "#f8f8f8", 2);
  if (!touch) line(g, "ENTER: COURSES", 146, "#f8f8f8", 2);
};

/** Whatever lies over the road for the current mode. */
export const drawScreen = (
  g: CanvasRenderingContext2D,
  s: Session,
  flash: boolean,
  touch: boolean,
  compact: boolean
): void => {
  if (s.mode === "title") (compact ? drawSmallTitle : drawTitle)(g, s, flash, touch);
  if (s.mode === "paused") (compact ? drawSmallPaused : drawPaused)(g, touch);
  if (s.mode === "over") (compact ? drawSmallResult : drawResult)(g, s, touch);
};
