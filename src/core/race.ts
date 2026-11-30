import type { Course, FlagColour, Segment, Thing } from './course.ts';
import {
  ACCEL,
  BRAKE,
  CAR_HALF_WIDTH,
  CENTRIFUGAL,
  CHECKPOINT_BONUS_SECONDS,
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
  START_SECONDS,
  STEER,
  TIME_BONUS_PER_SECOND,
  TIP_SECONDS,
  X_LIMIT,
} from './rules.ts';

export type Controls = {
  readonly throttle: boolean;
  readonly brake: boolean;
  /** -1 left, 0 straight, 1 right. */
  readonly steer: -1 | 0 | 1;
};

export const IDLE: Controls = { throttle: false, brake: false, steer: 0 };

/** Things that happened this tick, for sounds and messages. */
export type Event =
  'flag' | 'flag-run' | 'jump' | 'land' | 'tip' | 'crash' | 'checkpoint' | 'finish' | 'time-up';

export type Outcome = 'racing' | 'finished' | 'time-up';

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
  timeTicks: seconds(START_SECONDS),
  score: 0,
  nextColour: 0,
  run: 0,
  flags: 0,
  used: new Set(),
  events: [],
  outcome: 'racing',
});

export const segmentAt = (course: Course, z: number): Segment =>
  course.segments[Math.min(course.length - 1, Math.max(0, Math.floor(z / SEGMENT_LENGTH)))];

export const secondsLeft = (r: Race): number => Math.ceil(r.timeTicks * DT);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const newSpeed = (r: Race, c: Controls, offRoad: boolean): number => {
  if (r.crashTicks > 0) return 0;
  let v = r.speed;
  if (r.air > 0) return v;
  if (c.brake) v -= BRAKE * DT;
  else if (c.throttle) v += ACCEL * DT;
  else v -= COAST * DT;
  if (offRoad && v > OFF_ROAD_LIMIT) v = Math.max(OFF_ROAD_LIMIT, v - OFF_ROAD_DRAG * DT);
  return clamp(v, 0, MAX_SPEED);
};

const touches = (x: number, t: Thing) => Math.abs(x - t.x) < t.halfWidth + CAR_HALF_WIDTH;

type Hit = { key: string; thing: Thing };

/** Everything the buggy drove into between two distances. */
const hitsBetween = (r: Race, from: number, to: number, x: number): Hit[] => {
  const first = Math.floor(from / SEGMENT_LENGTH) + 1;
  const last = Math.floor(to / SEGMENT_LENGTH);
  const hits: Hit[] = [];
  for (let i = first; i <= last && i < r.course.length; i++)
    r.course.segments[i].things.forEach((t, n) => {
      const key = `${i}:${n}`;
      if (!r.used.has(key) && touches(x, t)) hits.push({ key, thing: t });
    });
  return hits;
};

type Changing =
  | 'speed'
  | 'air'
  | 'airSpeed'
  | 'tipTicks'
  | 'crashTicks'
  | 'score'
  | 'nextColour'
  | 'run'
  | 'flags';

/** Scratch state for one tick, changed in place while hits are applied. */
type Effects = { -readonly [K in Changing]: Race[K] } & { used: Set<string>; events: Event[] };

const crash = (e: Effects) => {
  e.speed = 0;
  e.crashTicks = seconds(CRASH_SECONDS);
  e.tipTicks = 0;
  e.run = 0;
  e.events.push('crash');
};

const applyHit = (e: Effects, { key, thing }: Hit) => {
  const high = e.air > CLEARS_LOW;
  switch (thing.kind) {
    case 'flag': {
      e.used.add(key);
      e.flags++;
      e.score += FLAG_POINTS;
      e.events.push('flag');
      if (thing.colour === e.nextColour) {
        e.run++;
        e.nextColour = ((e.nextColour + 1) % 5) as FlagColour;
        if (e.run === 5) {
          e.score += FLAG_RUN_BONUS;
          e.run = 0;
          e.events.push('flag-run');
        }
      }
      return;
    }
    case 'log':
      if (e.air > 0) return;
      e.used.add(key);
      e.airSpeed = JUMP_SPEED * (e.speed / MAX_SPEED);
      e.air = 1;
      e.events.push('jump');
      return;
    case 'rock':
      if (high) return;
      e.used.add(key);
      if (e.tipTicks > 0) crash(e);
      else {
        e.tipTicks = seconds(TIP_SECONDS);
        e.events.push('tip');
      }
      return;
    default:
      e.used.add(key);
      crash(e);
  }
};

const moveAir = (e: Effects) => {
  if (e.air <= 0) return;
  e.airSpeed -= GRAVITY * DT;
  e.air += e.airSpeed * DT;
  if (e.air <= 0) {
    e.air = 0;
    e.airSpeed = 0;
    e.events.push('land');
  }
};

/** Advances the race by one tick. */
export const step = (r: Race, c: Controls): Race => {
  if (r.outcome !== 'racing') return { ...r, events: [] };
  const seg = segmentAt(r.course, r.z);
  const offRoad = Math.abs(r.x) > 1;
  const speed = newSpeed(r, c, offRoad);
  const ratio = speed / MAX_SPEED;
  const steerPower = r.tipTicks > 0 ? 0.5 : 1;
  const steering = r.crashTicks > 0 || r.air > 0 ? 0 : c.steer * STEER * steerPower * ratio * DT;
  const x = clamp(r.x + steering - seg.curve * ratio * ratio * CENTRIFUGAL * DT, -X_LIMIT, X_LIMIT);
  const z = Math.min(r.z + speed * DT, (r.course.length - 1) * SEGMENT_LENGTH);

  const e: Effects = {
    speed,
    air: r.air,
    airSpeed: r.airSpeed,
    tipTicks: Math.max(0, r.tipTicks - 1),
    crashTicks: Math.max(0, r.crashTicks - 1),
    score: r.score,
    nextColour: r.nextColour,
    run: r.run,
    flags: r.flags,
    used: new Set(r.used),
    events: [],
  };
  moveAir(e);
  for (const hit of hitsBetween(r, r.z, z, x)) applyHit(e, hit);

  const passed = Math.floor(z / SEGMENT_LENGTH) - Math.floor(r.z / SEGMENT_LENGTH);
  let timeTicks = r.timeTicks - 1;
  for (let i = Math.floor(r.z / SEGMENT_LENGTH) + 1; i <= Math.floor(z / SEGMENT_LENGTH); i++)
    if (r.course.segments[i]?.checkpoint) {
      timeTicks += seconds(CHECKPOINT_BONUS_SECONDS);
      e.events.push('checkpoint');
    }
  let score = e.score + Math.max(0, passed) * POINTS_PER_SEGMENT;
  let outcome: Outcome = 'racing';
  if (segmentAt(r.course, z).finish) {
    outcome = 'finished';
    score += Math.ceil(timeTicks * DT) * TIME_BONUS_PER_SECOND;
    e.events.push('finish');
  } else if (timeTicks <= 0) {
    timeTicks = 0;
    outcome = 'time-up';
    e.events.push('time-up');
  }
  // After a crash the buggy is put back on the road where it stopped.
  const settledX = e.crashTicks === 1 ? clamp(x, -0.9, 0.9) : x;
  return { ...r, ...e, x: settledX, z, score, timeTicks, tick: r.tick + 1, outcome };
};
