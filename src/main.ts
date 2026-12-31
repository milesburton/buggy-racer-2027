import "./ui/style.css";
import { buildCourse } from "./engine/course.ts";
import { courseSpecs } from "./engine/courses.ts";
import { MAX_SPEED, TICKS_PER_SECOND } from "./engine/rules.ts";
import { drawBuggy } from "./render/buggy.ts";
import { drawScene, HEIGHT, WIDTH } from "./render/scene.ts";
import { loadSprites } from "./render/sprites.ts";
import { createAudio } from "./ui/audio.ts";
import { drawHud } from "./ui/hud.ts";
import { controlsFrom, keyAction, keyName, tapAction } from "./ui/input.ts";
import { listen } from "./ui/listeners.ts";
import { drawScreen } from "./ui/screens.ts";
import { type Action, act, courseOf, createSession, type Session, tick } from "./ui/session.ts";
import { loadBest, saveBest, type Store } from "./ui/storage.ts";

const canvas = document.getElementById("screen") as HTMLCanvasElement;
canvas.width = WIDTH;
canvas.height = HEIGHT;
const g = canvas.getContext("2d")!;
g.imageSmoothingEnabled = false;

const browserStore = (): Store | undefined => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
};

const store = browserStore();
const courses = courseSpecs.map(buildCourse);
const sprites = loadSprites();
const audio = createAudio();

let session: Session = createSession(
  courses,
  loadBest(
    store,
    courses.map((c) => c.id)
  ),
  new URLSearchParams(location.search).has("autopilot")
);
let carry = 0;
let last = performance.now();
let frames = 0;

const perform = (action: Action | undefined) => {
  if (!action) return;
  session = act(session, action);
};

const held = listen(canvas.parentElement!, canvas, {
  key: (key) => {
    audio.start();
    if (keyName(key) === "m") audio.toggleMute();
    perform(keyAction(key, session.mode));
  },
  tap: (point) => {
    audio.start();
    perform(tapAction(point, session.mode));
  },
  away: () => {
    if (session.mode === "racing") perform("pause");
  },
});

const advance = () => {
  const before = session;
  session = tick(before, controlsFrom(held.keys(), held.fingers()));
  if (before.mode !== "racing") return;
  audio.play(session.race.events);
  if (session.newBest && !before.newBest) saveBest(store, courseOf(session).id, session.race.score);
};

const report = () => {
  Object.assign(canvas.dataset, {
    mode: session.mode,
    course: courseOf(session).id,
    outcome: session.race.outcome,
    score: String(session.race.score),
    best: String(session.best[courseOf(session).id] ?? 0),
  });
};

/** A tap starts the race, but only holding drives it: say so to a touch player sat still. */
const holdHint = (): string =>
  held.touched() && held.fingers().length === 0 && session.race.speed === 0 && !session.autopilot
    ? "HOLD TO DRIVE"
    : "";

const draw = () => {
  const { race, mode } = session;
  const flash = (frames >> 3) % 2 === 0;
  drawScene(g, sprites, race);
  drawBuggy(g, sprites.buggy, race, session.input.steer, flash);
  if (mode !== "title")
    drawHud(g, race, {
      best: session.best[courseOf(session).id] ?? 0,
      message: mode === "racing" ? session.message || holdHint() : "",
      flash,
      autopilot: session.autopilot,
      pauseButton: held.touched(),
      progress: mode !== "over",
    });
  drawScreen(g, session, (frames >> 5) % 2 === 0, held.touched());
};

const frame = (now: number) => {
  carry += Math.min(0.25, Math.max(0, now - last) / 1000) * TICKS_PER_SECOND;
  last = now;
  frames++;
  while (carry >= 1) {
    advance();
    carry -= 1;
  }
  audio.engine(session.race.speed / MAX_SPEED, session.mode === "racing");
  draw();
  report();
  requestAnimationFrame(frame);
};

requestAnimationFrame(frame);
