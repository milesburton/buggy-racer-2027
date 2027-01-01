import type { Course, FlagColour, Segment, Thing } from "./course.ts";
import { buildRoute, type Route, type Side, sideOf } from "./route.ts";
import {
  ACCEL,
  BRAKE,
  BRIDGE_BONUS,
  CAR_HALF_WIDTH,
  CENTRIFUGAL,
  CLEARS_LOW,
  COAST,
  CRASH_SECONDS,
  DT,
  FLAG_POINTS,
  FLAG_RUN_BONUS,
  GATE_COMBO_LIMIT,
  GATE_POINTS,
  GRAVITY,
  JUMP_POINTS,
  JUMP_SPEED,
  KICKER_POINTS,
  KICKER_SECONDS,
  LOOP_BONUS,
  LOOP_LENGTH,
  LOOP_MIN_SPEED,
  MAX_SPEED,
  OFF_ROAD_DRAG,
  OFF_ROAD_LIMIT,
  POINTS_PER_SEGMENT,
  SCRAPE_DRAG,
  SEGMENT_LENGTH,
  SPLASH_POINTS,
  SPLASH_SECONDS,
  STEER,
  STEER_GRIP,
  STEER_RAMP_TICKS,
  TIME_BONUS_PER_SECOND,
  TIP_SECONDS,
  TUNNEL_BONUS,
  TUNNEL_EDGE,
  WATER_DRAG,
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
  | "two-wheels"
  | "gate"
  | "splash"
  | "tunnel-clear"
  | "bridge-clear"
  | "loop"
  | "loop-done"
  | "loop-fail"
  | "fall"
  | "crash"
  | "checkpoint"
  | "finish"
  | "time-up";

type Outcome = "racing" | "finished" | "time-up";

type Loop = {
  /** Distance travelled round it. */
  readonly arc: number;
  readonly entrySpeed: number;
  /** Fast enough at the foot to get round. */
  readonly made: boolean;
};

export type Race = {
  readonly course: Course;
  /** The road ahead, following the side the buggy is on at forks not yet reached. */
  readonly route: Route;
  readonly tick: number;
  /** Distance travelled along the route (world units). */
  readonly z: number;
  readonly x: number;
  readonly speed: number;
  /** How far the wheel is turned, -1 to 1. */
  readonly wheel: number;
  /** No scrape or fall yet in the tunnel or on the bridge being driven. */
  readonly clean: boolean;
  /** Height above the road while jumping. */
  readonly air: number;
  readonly airSpeed: number;
  readonly tipTicks: number;
  readonly crashTicks: number;
  readonly splashTicks: number;
  readonly loop: Loop | null;
  /** Segment of the last loop completed, and whether the current crash is a fall from one. */
  readonly loopedAt: number;
  readonly fell: boolean;
  readonly timeTicks: number;
  readonly score: number;
  /** Colour expected next for a flag run, and how many in a row so far. */
  readonly nextColour: FlagColour;
  readonly run: number;
  readonly flags: number;
  /** Gates taken in a row. */
  readonly combo: number;
  /** Things already hit or collected, keyed "segment:index", so each counts once. */
  readonly used: ReadonlySet<string>;
  readonly events: readonly Event[];
  readonly outcome: Outcome;
};

const seconds = (s: number) => Math.round(s / DT);

export const newRace = (course: Course): Race => ({
  course,
  route: buildRoute(course),
  tick: 0,
  z: 0,
  x: 0,
  speed: 0,
  wheel: 0,
  clean: false,
  air: 0,
  airSpeed: 0,
  tipTicks: 0,
  crashTicks: 0,
  splashTicks: 0,
  loop: null,
  loopedAt: -1,
  fell: false,
  timeTicks: seconds(course.startSeconds),
  score: 0,
  nextColour: 0,
  run: 0,
  flags: 0,
  combo: 0,
  used: new Set(),
  events: [],
  outcome: "racing",
});

const segmentIndex = (z: number): number => Math.floor(z / SEGMENT_LENGTH);

export const segmentAt = (route: Route, z: number): Segment =>
  route.segments[Math.min(route.length - 1, Math.max(0, segmentIndex(z)))]!;

export const secondsLeft = (r: Race): number => Math.ceil(r.timeTicks * DT);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const pedalled = (speed: number, c: Controls): number => {
  if (c.brake) return speed - BRAKE * DT;
  return c.throttle ? speed + ACCEL * DT : speed - COAST * DT;
};

const newSpeed = (r: Race, c: Controls, seg: Segment): number => {
  if (r.crashTicks > 0) return 0;
  if (r.air > 0) return r.speed;
  const v = pedalled(r.speed, c);
  const offRoad = seg.zone === undefined && Math.abs(r.x) > seg.width;
  const bogged =
    offRoad && v > OFF_ROAD_LIMIT ? Math.max(OFF_ROAD_LIMIT, v - OFF_ROAD_DRAG * DT) : v;
  const scraping = seg.zone === "tunnel" && Math.abs(r.x) >= TUNNEL_EDGE;
  return clamp(scraping ? bogged - SCRAPE_DRAG * DT : bogged, 0, MAX_SPEED);
};

const touches = (x: number, t: Thing) => Math.abs(x - t.x) < t.halfWidth + CAR_HALF_WIDTH;

type Hit = { readonly key: string; readonly thing: Thing };

const segmentsPassed = (r: Race, to: number): readonly Segment[] =>
  r.route.segments.slice(segmentIndex(r.z) + 1, segmentIndex(to) + 1);

/** Everything the buggy reached between here and a distance. Gates count even when missed. */
const hitsUpTo = (r: Race, to: number, x: number): readonly Hit[] =>
  segmentsPassed(r, to).flatMap((s) =>
    s.things
      .map((thing, n) => ({ key: `${s.index}:${n}`, thing }))
      .filter((h) => !r.used.has(h.key) && (h.thing.kind === "gate" || touches(x, h.thing)))
  );

/** The parts of the race that hits and landings change within one tick. */
type Effects = Pick<
  Race,
  | "x"
  | "speed"
  | "air"
  | "airSpeed"
  | "tipTicks"
  | "crashTicks"
  | "splashTicks"
  | "score"
  | "nextColour"
  | "run"
  | "flags"
  | "combo"
  | "used"
  | "events"
>;

const emit = (e: Effects, ...events: Event[]): Effects => ({
  ...e,
  events: [...e.events, ...events],
});

const use = (e: Effects, key: string): Effects => ({ ...e, used: new Set([...e.used, key]) });

const crash = (e: Effects): Effects =>
  emit(
    { ...e, speed: 0, crashTicks: seconds(CRASH_SECONDS), tipTicks: 0, run: 0, combo: 0 },
    "crash"
  );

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

const gate = (e: Effects, t: Thing): Effects => {
  if (Math.abs(e.x - t.x) > t.halfWidth) return { ...e, combo: 0 };
  const combo = Math.min(GATE_COMBO_LIMIT, e.combo + 1);
  return emit({ ...e, combo, score: e.score + GATE_POINTS * combo }, "gate");
};

const applyHit = (e: Effects, { key, thing }: Hit): Effects => {
  switch (thing.kind) {
    case "flag":
      return collect(use(e, key), thing.colour);
    case "gate":
      return gate(use(e, key), thing);
    case "log":
      if (e.air > 0) return e;
      return emit(
        {
          ...use(e, key),
          air: 1,
          airSpeed: JUMP_SPEED * (e.speed / MAX_SPEED),
          score: e.score + JUMP_POINTS,
        },
        "jump"
      );
    case "water":
      if (e.air > 0) return e;
      return emit(
        {
          ...use(e, key),
          speed: e.speed * WATER_DRAG,
          splashTicks: seconds(SPLASH_SECONDS),
          score: e.score + SPLASH_POINTS,
        },
        "splash"
      );
    case "kicker":
      if (e.air > 0) return e;
      return emit(
        { ...use(e, key), tipTicks: seconds(KICKER_SECONDS), score: e.score + KICKER_POINTS },
        "two-wheels"
      );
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

/** Off the side of a bridge: into the water, and back onto the middle of the deck. */
const fallOff = (e: Effects, seg: Segment): Effects => {
  const over = seg.zone === "bridge" && seg.width < 1 && Math.abs(e.x) > seg.width;
  if (!over || e.air > 0 || e.crashTicks > 0) return e;
  return emit(crash({ ...e, x: 0, splashTicks: seconds(SPLASH_SECONDS) }), "fall");
};

/** The wheel winds on over a few ticks and springs back at once. */
const turn = (wheel: number, steer: Controls["steer"]): number => {
  if (steer === 0) return 0;
  const from = Math.sign(wheel) === steer ? Math.abs(wheel) : 0;
  return steer * Math.min(1, from + 1 / STEER_RAMP_TICKS);
};

/** Pays out for a tunnel or bridge left without a scrape or a fall. */
const zoneExit = (
  e: Effects,
  from: Segment["zone"],
  to: Segment["zone"],
  clean: boolean
): Effects => {
  if (!from || from === to || !clean || e.crashTicks > 0) return e;
  const bonus = from === "tunnel" ? TUNNEL_BONUS : BRIDGE_BONUS;
  return emit({ ...e, score: e.score + bonus }, `${from}-clear`);
};

type Clock = {
  readonly timeTicks: number;
  readonly score: number;
  readonly outcome: Outcome;
  readonly events: readonly Event[];
};

/** Checkpoint time, distance points, and whether the race has ended. */
const settle = (r: Race, z: number, score: number, events: readonly Event[]): Clock => {
  const crossed = segmentsPassed(r, z).filter((s) => s.checkpoint).length;
  const timeTicks = r.timeTicks - 1 + crossed * seconds(r.course.bonusSeconds);
  const passed = Math.max(0, segmentIndex(z) - segmentIndex(r.z));
  const total = score + passed * POINTS_PER_SEGMENT;
  const all = [...events, ...Array.from({ length: crossed }, () => "checkpoint" as const)];
  if (segmentAt(r.route, z).finish) {
    const bonus = Math.ceil(timeTicks * DT) * TIME_BONUS_PER_SECOND;
    return { timeTicks, score: total + bonus, outcome: "finished", events: [...all, "finish"] };
  }
  if (timeTicks <= 0)
    return { timeTicks: 0, score: total, outcome: "time-up", events: [...all, "time-up"] };
  return { timeTicks, score: total, outcome: "racing", events: all };
};

/** How far up a loop a buggy that is too slow gets before it drops off. */
export const loopReach = (entrySpeed: number): number =>
  LOOP_LENGTH * 0.45 * clamp(entrySpeed / LOOP_MIN_SPEED, 0.15, 1);

/** A tick spent going round a loop, or falling off it. */
const stepLoop = (r: Race, loop: Loop): Race => {
  const reach = loopReach(loop.entrySpeed);
  const speed = loop.made
    ? loop.entrySpeed
    : Math.max(MAX_SPEED * 0.12, loop.entrySpeed * (1 - loop.arc / reach));
  const arc = loop.arc + speed * DT;
  const base = { ...r, speed, x: r.x * 0.85, tick: r.tick + 1 };
  if (arc < (loop.made ? LOOP_LENGTH : reach))
    return { ...base, loop: { ...loop, arc }, ...settle(r, r.z, r.score, []) };
  if (loop.made) {
    const clock = settle(r, r.z, r.score + LOOP_BONUS, ["loop-done"]);
    return { ...base, loop: null, loopedAt: segmentIndex(r.z), ...clock };
  }
  return {
    ...base,
    loop: null,
    fell: true,
    speed: 0,
    x: 0,
    run: 0,
    combo: 0,
    crashTicks: seconds(CRASH_SECONDS),
    ...settle(r, r.z, r.score, ["loop-fail", "crash"]),
  };
};

/** Before a fork the road ahead follows the side the buggy is on; past it, the choice stands. */
const routeFor = (r: Race, x: number): Route => {
  const here = segmentIndex(r.z);
  const n = r.route.forks.findIndex((f) => f.start > here);
  const fork = r.route.forks[n];
  if (!fork || fork.side === sideOf(x)) return r.route;
  const sides: Side[] = [...r.route.forks.slice(0, n).map((f) => f.side), sideOf(x)];
  return buildRoute(r.course, sides);
};

const driveOn = (r: Race, c: Controls): Race => {
  const seg = segmentAt(r.route, r.z);
  const speed = newSpeed(r, c, seg);
  const ratio = speed / MAX_SPEED;
  const steerPower = r.tipTicks > 0 ? 0.5 : 1;
  const wheel = turn(r.wheel, c.steer);
  const grip = Math.min(1, ratio * STEER_GRIP);
  const steering = r.crashTicks > 0 || r.air > 0 ? 0 : wheel * STEER * steerPower * grip * DT;
  const limit = seg.zone === "tunnel" ? TUNNEL_EDGE : X_LIMIT;
  const x = clamp(r.x + steering - seg.curve * ratio * ratio * CENTRIFUGAL * DT, -limit, limit);
  const chosen: Race = { ...r, route: routeFor(r, x) };
  const ahead = Math.min(r.z + speed * DT, (chosen.route.length - 1) * SEGMENT_LENGTH);
  const loopSeg = segmentsPassed(chosen, ahead).find((s) => s.loop);
  const z = loopSeg ? loopSeg.index * SEGMENT_LENGTH : ahead;

  const start: Effects = {
    x,
    speed,
    air: r.air,
    airSpeed: r.airSpeed,
    tipTicks: Math.max(0, r.tipTicks - 1),
    crashTicks: Math.max(0, r.crashTicks - 1),
    splashTicks: Math.max(0, r.splashTicks - 1),
    score: r.score,
    nextColour: r.nextColour,
    run: r.run,
    flags: r.flags,
    combo: r.combo,
    used: r.used,
    events: [],
  };
  const hit = hitsUpTo(chosen, z, x).reduce(applyHit, moveAir(start));
  const under = segmentAt(chosen.route, z);
  const fallen = fallOff(hit, under);
  const entered = under.zone !== undefined && under.zone !== seg.zone;
  const scraped = under.zone === "tunnel" && Math.abs(fallen.x) >= TUNNEL_EDGE;
  const e = zoneExit(fallen, seg.zone, under.zone, r.clean);
  const clean = (entered || r.clean) && !scraped && e.crashTicks === 0;
  // After a crash the buggy is put back on the road where it stopped.
  const settledX = e.crashTicks === 1 ? clamp(e.x, -0.9, 0.9) : e.x;
  const loop: Loop | null =
    loopSeg && e.crashTicks === 0
      ? { arc: 0, entrySpeed: e.speed, made: e.speed >= LOOP_MIN_SPEED }
      : null;
  return {
    ...chosen,
    ...e,
    ...settle(chosen, z, e.score, loop ? [...e.events, "loop"] : e.events),
    loop,
    wheel,
    clean,
    fell: r.fell && e.crashTicks > 0,
    air: loop ? 0 : e.air,
    x: settledX,
    z,
    tick: r.tick + 1,
  };
};

/** Advances the race by one tick. */
export const step = (r: Race, c: Controls): Race => {
  if (r.outcome !== "racing") return { ...r, events: [] };
  return r.loop ? stepLoop(r, r.loop) : driveOn(r, c);
};
