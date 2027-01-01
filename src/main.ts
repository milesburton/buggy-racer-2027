import "./ui/style.css";
import { buildCourse } from "./engine/course.ts";
import { courseSpecs } from "./engine/courses.ts";
import { LOOP_LENGTH, MAX_SPEED, SEGMENT_LENGTH, TICKS_PER_SECOND } from "./engine/rules.ts";
import { drawBuggy } from "./render/buggy.ts";
import { buggyPose, drawScene, HEIGHT, WIDTH } from "./render/scene.ts";
import { loadSprites } from "./render/sprites.ts";
import { createAudio } from "./ui/audio.ts";
import { createCabinet } from "./ui/cabinet.ts";
import { drawHud } from "./ui/hud.ts";
import { controlsFrom, keyAction, keyName, padsFor, pressedPads, tapAction } from "./ui/input.ts";
import { listen } from "./ui/listeners.ts";
import { options } from "./ui/options.ts";
import { LAMPS, padAction } from "./ui/pads.ts";
import { drawScreen } from "./ui/screens.ts";
import { type Action, act, courseOf, createSession, type Session, tick } from "./ui/session.ts";
import { loadBest, saveBest, type Store } from "./ui/storage.ts";

const canvas = document.getElementById("screen") as HTMLCanvasElement;
canvas.width = WIDTH;
canvas.height = HEIGHT;
const g = canvas.getContext("2d")!;
g.imageSmoothingEnabled = false;

/** Picture width, in CSS pixels, under which the lettering is doubled. */
const COMPACT_BELOW = 480;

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
const asked = options(location.search);
const area = document.getElementById("cabinet")!;
const cabinet = createCabinet(area);
let muted = false;

let session: Session = createSession(
  courses,
  loadBest(
    store,
    courses.map((c) => c.id)
  ),
  asked.autopilot,
  Math.max(
    0,
    courses.findIndex((c) => c.id === asked.course)
  )
);
let carry = 0;
let last = performance.now();
let frames = 0;

const perform = (action: Action | undefined) => {
  if (!action) return;
  session = act(session, action);
};

const toggleSound = () => {
  muted = audio.toggleMute();
};

const held = listen(area, canvas, {
  key: (key) => {
    audio.start();
    if (keyName(key) === "m") toggleSound();
    perform(keyAction(key, session.mode));
  },
  tap: (point) => perform(tapAction(point, session.mode)),
  pad: (pad) => perform(padAction(pad, session.mode)),
  lamp: (place) => perform(LAMPS[session.mode][place]?.action),
  sound: toggleSound,
  gesture: audio.start,
  away: () => {
    if (session.mode === "racing") perform("pause");
  },
});

const advance = () => {
  const before = session;
  session = tick(before, controlsFrom(held.keys(), held.pads()));
  if (before.mode !== "racing") return;
  audio.play(session.race.events);
  if (session.newBest && !before.newBest) saveBest(store, courseOf(session).id, session.race.score);
};

/** What lies a little way ahead, by name. */
const nearby = (): string => {
  const { race } = session;
  const here = Math.floor(race.z / SEGMENT_LENGTH);
  const close = race.route.segments.slice(here + 8, here + 22);
  return [
    ...new Set(
      close.flatMap((s) => [
        ...s.things.filter((t) => Math.abs(t.x) <= 1).map((t) => t.kind),
        ...(s.zone ? [s.zone] : []),
        ...(s.loop ? ["loop"] : []),
      ])
    ),
  ].join(" ");
};

/** The state of the game on the canvas, for the browser tests and the screenshot script. */
const report = () => {
  const { race } = session;
  const here = Math.floor(race.z / SEGMENT_LENGTH);
  const n = race.route.forks.findIndex((f) => here < f.end);
  const fork = race.route.forks[n];
  Object.assign(canvas.dataset, {
    mode: session.mode,
    course: courseOf(session).id,
    outcome: session.race.outcome,
    score: String(session.race.score),
    best: String(session.best[courseOf(session).id] ?? 0),
    segment: String(here),
    near: nearby(),
    loopIn: String(
      (race.route.segments.find((s) => s.loop && s.index > here)?.index ?? Infinity) - here
    ),
    zone: race.route.segments[here]?.zone ?? "",
    loop: race.loop ? (race.loop.arc / LOOP_LENGTH).toFixed(2) : "",
    events: race.events.join(" "),
    fork: fork ? `${n} ${fork.side} ${here - fork.start}` : "",
  });
};

/** Only the pedal drives: say so to a touch player sat still. */
const pedalHint = (): string =>
  held.touched() && !held.pads().has("gas") && session.race.speed === 0 && !session.autopilot
    ? "HOLD GO TO DRIVE"
    : "";

/** The pads shown pressed: the player's, or the computer's while it races. */
const lit = () =>
  session.autopilot && session.mode === "racing"
    ? padsFor(session.input)
    : pressedPads(held.keys(), held.pads());

const draw = () => {
  const { race, mode } = session;
  const flash = (frames >> 3) % 2 === 0;
  drawScene(g, sprites, race);
  drawBuggy(g, sprites.buggy, race, session.input.steer, flash, buggyPose(race));
  // A picture this narrow makes the smallest lettering unreadable.
  const compact = canvas.clientWidth < COMPACT_BELOW;
  if (mode !== "title")
    drawHud(g, race, {
      best: session.best[courseOf(session).id] ?? 0,
      message: mode === "racing" ? session.message || pedalHint() : "",
      flash,
      autopilot: session.autopilot !== null,
      progress: mode !== "over",
      compact,
    });
  drawScreen(g, session, (frames >> 5) % 2 === 0, held.touched(), compact);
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
  cabinet.show(session.mode, lit(), muted);
  report();
  requestAnimationFrame(frame);
};

requestAnimationFrame(frame);
