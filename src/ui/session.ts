import { drive, type Plan } from "../engine/autopilot.ts";
import type { Course } from "../engine/course.ts";
import { type Controls, type Event, IDLE, newRace, type Race, step } from "../engine/race.ts";
import { BRIDGE_BONUS, SPLASH_POINTS, TICKS_PER_SECOND, TUNNEL_BONUS } from "../engine/rules.ts";
import type { Best } from "./storage.ts";

// Which screen is showing and how it changes. Pure: main.ts does the sounds and saving.

export type Mode = "title" | "racing" | "paused" | "over";

export type Action =
  | "confirm"
  | "retry"
  | "quit"
  | "pause"
  | "previous"
  | "next"
  | { readonly course: number };

export type Session = {
  readonly courses: readonly Course[];
  readonly selected: number;
  readonly mode: Mode;
  readonly race: Race;
  /** What was last driven, for drawing the lean of the buggy. */
  readonly input: Controls;
  readonly best: Best;
  readonly newBest: boolean;
  readonly message: string;
  readonly messageTicks: number;
  /** Ticks spent on the results screen, so a held key or finger cannot skip it. */
  readonly overTicks: number;
  /** Set when the computer drives the races too; their scores are not kept. */
  readonly autopilot: Plan | null;
};

const RESULT_HOLD = TICKS_PER_SECOND / 2;

export const courseOf = (s: Session): Course => s.courses[s.selected]!;

export const createSession = (
  courses: readonly Course[],
  best: Best,
  autopilot: Plan | null = null,
  selected = 0
): Session => ({
  courses,
  selected,
  mode: "title",
  race: newRace(courses[selected]!),
  input: IDLE,
  best,
  newBest: false,
  message: "",
  messageTicks: 0,
  overTicks: 0,
  autopilot,
});

const say = (s: Session, message: string, seconds = 1.2): Session => ({
  ...s,
  message,
  messageTicks: Math.round(seconds * TICKS_PER_SECOND),
});

const start = (s: Session): Session =>
  say({ ...s, mode: "racing", race: newRace(courseOf(s)), newBest: false, overTicks: 0 }, "GO!");

const toTitle = (s: Session): Session => ({ ...s, mode: "title", race: newRace(courseOf(s)) });

const choose = (s: Session, index: number): Session => {
  const selected = (index + s.courses.length) % s.courses.length;
  return toTitle({ ...s, selected });
};

const onTitle = (s: Session, a: Action): Session => {
  if (a === "confirm") return start(s);
  if (a === "previous") return choose(s, s.selected - 1);
  if (a === "next") return choose(s, s.selected + 1);
  if (typeof a === "object" && a.course < s.courses.length) return choose(s, a.course);
  return s;
};

const onRacing = (s: Session, a: Action): Session => (a === "pause" ? { ...s, mode: "paused" } : s);

const onPaused = (s: Session, a: Action): Session => {
  if (a === "pause" || a === "confirm") return { ...s, mode: "racing" };
  if (a === "retry") return start(s);
  return a === "quit" ? toTitle(s) : s;
};

const onOver = (s: Session, a: Action): Session => {
  if (s.overTicks < RESULT_HOLD) return s;
  if (a === "retry") return start(s);
  return a === "confirm" || a === "quit" ? toTitle(s) : s;
};

const HANDLERS: Record<Mode, (s: Session, a: Action) => Session> = {
  title: onTitle,
  racing: onRacing,
  paused: onPaused,
  over: onOver,
};

export const act = (s: Session, a: Action): Session => HANDLERS[s.mode](s, a);

type Message = readonly [string, number];

const MESSAGES: Partial<Record<Event, Message>> = {
  checkpoint: ["EXTENDED TIME!", 1.2],
  "flag-run": ["FLAG RUN BONUS!", 1.2],
  "two-wheels": ["TWO WHEELS!", 1],
  splash: [`SPLASH +${SPLASH_POINTS}`, 0.8],
  "tunnel-clear": [`CLEAN TUNNEL +${TUNNEL_BONUS}`, 1.4],
  "bridge-clear": [`BRIDGE CLEAR +${BRIDGE_BONUS}`, 1.4],
  crash: ["CRASH!", 0.8],
  fall: ["OFF THE BRIDGE!", 1.4],
  loop: ["HOLD ON!", 0.8],
  "loop-done": ["LOOP THE LOOP!", 1.4],
  "loop-fail": ["TOO SLOW!", 1.4],
};

/** What to shout about an event, if anything. */
const messageFor = (e: Event, race: Race): Message | undefined =>
  e === "gate" ? [`GATE X${race.combo}`, 0.7] : MESSAGES[e];

const finishRace = (s: Session): Session => {
  const { id } = courseOf(s);
  const newBest = !s.autopilot && s.race.score > (s.best[id] ?? 0);
  return {
    ...s,
    mode: "over",
    overTicks: 0,
    newBest,
    best: newBest ? { ...s.best, [id]: s.race.score } : s.best,
  };
};

const tickRace = (s: Session, player: Controls): Session => {
  const input = s.autopilot ? drive(s.race, s.autopilot) : player;
  const race = step(s.race, input);
  const messageTicks = Math.max(0, s.messageTicks - 1);
  const faded = {
    ...s,
    race,
    input,
    messageTicks,
    message: messageTicks > 0 ? s.message : "",
  };
  // A crash is the less telling half of a fall, so the fall has the last word.
  const told = race.events.filter(
    (e) => e !== "crash" || !race.events.some((o) => o === "fall" || o === "loop-fail")
  );
  const spoken = told.reduce((acc, e) => {
    const m = messageFor(e, race);
    return m ? say(acc, ...m) : acc;
  }, faded);
  return race.outcome === "racing" ? spoken : finishRace(spoken);
};

/** The title screen's demonstration drive, which starts again when it ends. */
const tickDemo = (s: Session): Session => {
  const input = drive(s.race);
  const race = step(s.race, input);
  return { ...s, input, race: race.outcome === "racing" ? race : newRace(courseOf(s)) };
};

/** Advances one sixtieth of a second. `player` is what the keys and fingers are asking for. */
export const tick = (s: Session, player: Controls): Session => {
  if (s.mode === "title") return tickDemo(s);
  if (s.mode === "racing") return tickRace(s, player);
  if (s.mode === "over") return { ...s, overTicks: s.overTicks + 1 };
  return s;
};
