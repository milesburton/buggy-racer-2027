import type { Course, FlagColour, Segment, Thing } from "./course.ts";
import {
  ACCEL,
  BRAKE,
  CAR_HALF_WIDTH,
  CENTRIFUGAL,
  CLEARS_LOW,
  COAST,
  CRASH_SECONDS,
  DT,
  FLAG_POINTS,
  FLAG_RUN_BONUS,
  GRAVITY,
  JUMP_SPEED,
  MAX_SPEED,
  OFF_ROAD_DRAG,
  OFF_ROAD_LIMIT,
  POINTS_PER_SEGMENT,
  SEGMENT_LENGTH,
  STEER,
  TIME_BONUS_PER_SECOND,
  TIP_SECONDS,
  X_LIMIT,
} from "./rules.ts";

export type Controls = {
  readonly throttle: boolean;
  readonly brake: boolean;
  /** -1 left, 0 straight, 1 right. */
  readonly steer: -1 | 0 | 1;
};

export const IDLE: Controls = { throttle: false, brake: false, steer: 0 };

/** Things that happened this tick, for sounds and messages. */
export type Event =
  | "flag"
  | "flag-run"
  | "jump"
  | "land"
  | "tip"
  | "crash"
  | "checkpoint"
  | "finish"
  | "time-up";

type Outcome = "racing" | "finished" | "time-up";

export type Race = {
  readonly course: Course;
  readonly tick: number;
  /** Distance travelled along the course (world units). */
  readonly z: number;
  readonly x: number;
  readonly speed: number;
  /** Height above the road while jumping. */
  readonly air: number;
  readonly airSpeed: number;
  readonly tipTicks: number;
  readonly crashTicks: number;
  readonly timeTicks: number;
  readonly score: number;
  /** Colour expected next for a flag run, and how many in a row so far. */
  readonly nextColour: FlagColour;
  readonly run: number;
  readonly flags: number;
  /** Things already hit or collected, keyed "segment:index", so each counts once. */
  readonly used: ReadonlySet<string>;
  readonly events: readonly Event[];
  readonly outcome: Outcome;
};

const seconds = (s: number) => Math.round(s / DT);

export const newRace = (course: Course): Race => ({
  course,
  tick: 0,
  z: 0,
  x: 0,
  speed: 0,
  air: 0,
  airSpeed: 0,
  tipTicks: 0,
  crashTicks: 0,
  timeTicks: seconds(course.startSeconds),
  score: 0,
  nextColour: 0,
  run: 0,
  flags: 0,
  used: new Set(),
  events: [],
  outcome: "racing",
});

const segmentIndex = (z: number): number => Math.floor(z / SEGMENT_LENGTH);

export const segmentAt = (course: Course, z: number): Segment =>
  course.segments[Math.min(course.length - 1, Math.max(0, segmentIndex(z)))]!;

export const secondsLeft = (r: Race): number => Math.ceil(r.timeTicks * DT);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const pedalled = (speed: number, c: Controls): number => {
  if (c.brake) return speed - BRAKE * DT;
  return c.throttle ? speed + ACCEL * DT : speed - COAST * DT;
};

const newSpeed = (r: Race, c: Controls, offRoad: boolean): number => {
  if (r.crashTicks > 0) return 0;
  if (r.air > 0) return r.speed;
  const v = pedalled(r.speed, c);
  const bogged =
    offRoad && v > OFF_ROAD_LIMIT ? Math.max(OFF_ROAD_LIMIT, v - OFF_ROAD_DRAG * DT) : v;
  return clamp(bogged, 0, MAX_SPEED);
};

const touches = (x: number, t: Thing) => Math.abs(x - t.x) < t.halfWidth + CAR_HALF_WIDTH;

type Hit = { readonly key: string; readonly thing: Thing };

const segmentsPassed = (r: Race, to: number): readonly Segment[] =>
  r.course.segments.slice(segmentIndex(r.z) + 1, segmentIndex(to) + 1);

/** Everything the buggy drove into between here and a distance. */
const hitsUpTo = (r: Race, to: number, x: number): readonly Hit[] =>
  segmentsPassed(r, to).flatMap((s) =>
    s.things
      .map((thing, n) => ({ key: `${s.index}:${n}`, thing }))
      .filter((h) => !r.used.has(h.key) && touches(x, h.thing))
  );

/** The parts of the race that hits and landings change within one tick. */
type Effects = Pick<
  Race,
  | "speed"
  | "air"
  | "airSpeed"
  | "tipTicks"
  | "crashTicks"
  | "score"
  | "nextColour"
  | "run"
  | "flags"
  | "used"
  | "events"
>;

const emit = (e: Effects, event: Event): Effects => ({ ...e, events: [...e.events, event] });

const use = (e: Effects, key: string): Effects => ({ ...e, used: new Set([...e.used, key]) });

const crash = (e: Effects): Effects =>
  emit({ ...e, speed: 0, crashTicks: seconds(CRASH_SECONDS), tipTicks: 0, run: 0 }, "crash");

const advanceRun = (e: Effects): Effects => {
  const run = e.run + 1;
  const nextColour = ((e.nextColour + 1) % 5) as FlagColour;
  if (run < 5) return { ...e, run, nextColour };
  return emit({ ...e, run: 0, nextColour, score: e.score + FLAG_RUN_BONUS }, "flag-run");
};

const collect = (e: Effects, colour: FlagColour | undefined): Effects => {
  const got = emit({ ...e, flags: e.flags + 1, score: e.score + FLAG_POINTS }, "flag");
  return colour === got.nextColour ? advanceRun(got) : got;
};

const applyHit = (e: Effects, { key, thing }: Hit): Effects => {
  switch (thing.kind) {
    case "flag":
      return collect(use(e, key), thing.colour);
    case "log":
      if (e.air > 0) return e;
      return emit({ ...use(e, key), air: 1, airSpeed: JUMP_SPEED * (e.speed / MAX_SPEED) }, "jump");
    case "rock": {
      if (e.air > CLEARS_LOW) return e;
      if (e.tipTicks > 0) return crash(use(e, key));
      return emit({ ...use(e, key), tipTicks: seconds(TIP_SECONDS) }, "tip");
    }
    default:
      return crash(use(e, key));
  }
};

const moveAir = (e: Effects): Effects => {
  if (e.air <= 0) return e;
  const airSpeed = e.airSpeed - GRAVITY * DT;
  const air = e.air + airSpeed * DT;
  if (air > 0) return { ...e, air, airSpeed };
  return emit({ ...e, air: 0, airSpeed: 0 }, "land");
};

type Clock = {
  readonly timeTicks: number;
  readonly score: number;
  readonly outcome: Outcome;
  readonly events: readonly Event[];
};

/** Checkpoint time, distance points, and whether the race has ended. */
const settle = (r: Race, z: number, e: Effects): Clock => {
  const crossed = segmentsPassed(r, z).filter((s) => s.checkpoint).length;
  const timeTicks = r.timeTicks - 1 + crossed * seconds(r.course.bonusSeconds);
  const passed = segmentIndex(z) - segmentIndex(r.z);
  const score = e.score + Math.max(0, passed) * POINTS_PER_SEGMENT;
  const events = [...e.events, ...Array.from({ length: crossed }, () => "checkpoint" as const)];
  if (segmentAt(r.course, z).finish) {
    const bonus = Math.ceil(timeTicks * DT) * TIME_BONUS_PER_SECOND;
    return { timeTicks, score: score + bonus, outcome: "finished", events: [...events, "finish"] };
  }
  if (timeTicks <= 0)
    return { timeTicks: 0, score, outcome: "time-up", events: [...events, "time-up"] };
  return { timeTicks, score, outcome: "racing", events };
};

/** Advances the race by one tick. */
export const step = (r: Race, c: Controls): Race => {
  if (r.outcome !== "racing") return { ...r, events: [] };
  const seg = segmentAt(r.course, r.z);
  const speed = newSpeed(r, c, Math.abs(r.x) > 1);
  const ratio = speed / MAX_SPEED;
  const steerPower = r.tipTicks > 0 ? 0.5 : 1;
  const steering = r.crashTicks > 0 || r.air > 0 ? 0 : c.steer * STEER * steerPower * ratio * DT;
  const x = clamp(r.x + steering - seg.curve * ratio * ratio * CENTRIFUGAL * DT, -X_LIMIT, X_LIMIT);
  const z = Math.min(r.z + speed * DT, (r.course.length - 1) * SEGMENT_LENGTH);

  const start: Effects = {
    speed,
    air: r.air,
    airSpeed: r.airSpeed,
    tipTicks: Math.max(0, r.tipTicks - 1),
    crashTicks: Math.max(0, r.crashTicks - 1),
    score: r.score,
    nextColour: r.nextColour,
    run: r.run,
    flags: r.flags,
    used: r.used,
    events: [],
  };
  const e = hitsUpTo(r, z, x).reduce(applyHit, moveAir(start));
  // After a crash the buggy is put back on the road where it stopped.
  const settledX = e.crashTicks === 1 ? clamp(x, -0.9, 0.9) : x;
  return { ...r, ...e, ...settle(r, z, e), x: settledX, z, tick: r.tick + 1 };
};
