import { LANES, type Segment, type Thing } from "./course.ts";
import { type Controls, type Race, segmentAt } from "./race.ts";
import type { Side } from "./route.ts";
import { CAR_HALF_WIDTH, MAX_SPEED, SEGMENT_LENGTH } from "./rules.ts";

// A simple driver for the title-screen demo, and the tests' proof that every branch of every course
// can be finished. It looks a little way ahead, picks the lane with the least trouble (and the most
// flags), and steers towards it.

const LOOK_AHEAD = 30;
/** How early it commits to a side before a fork, or lines up with a bridge. */
const FORK_SIGHT = 75;
const BRIDGE_SIGHT = 40;

export type Plan = {
  /** The branch to take at each fork; missing ones alternate. */
  readonly sides?: readonly Side[];
  /** Fraction of top speed to hold, for a more cautious driver. */
  readonly pace?: number;
};

const blocks = (t: Thing) => ["rock", "boulder", "tree", "cactus", "sign"].includes(t.kind);

const APPEAL: Partial<Record<Thing["kind"], number>> = {
  flag: 5,
  gate: 8,
  water: -6,
  kicker: -2,
};

/** What one thing, some segments ahead, adds to or takes from a lane's appeal. */
const thingScore = (r: Race, lane: number, t: Thing, ahead: number): number => {
  // Nearer trouble matters more than trouble further down the road.
  const nearness = 1 - ahead / LOOK_AHEAD;
  const reach = t.halfWidth + CAR_HALF_WIDTH + 0.05;
  // Close ahead, the whole sweep from here to the lane must be clear, not just the lane.
  const lo = Math.min(lane, r.x) - reach;
  const hi = Math.max(lane, r.x) + reach;
  const inTheWay = ahead < 10 && blocks(t) && t.x > lo && t.x < hi ? -200 * nearness : 0;
  if (Math.abs(lane - t.x) >= reach) return inTheWay;
  if (blocks(t)) return inTheWay - (20 + 100 * nearness);
  return inTheWay + (APPEAL[t.kind] ?? 0) * nearness;
};

const ahead = (r: Race, count: number): readonly Segment[] => {
  const from = Math.floor(r.z / SEGMENT_LENGTH) + 1;
  return r.route.segments.slice(from, from + count);
};

const laneScore = (r: Race, lane: number): number =>
  ahead(r, LOOK_AHEAD)
    .flatMap((s, distance) => s.things.map((t) => thingScore(r, lane, t, distance)))
    .reduce((sum, score) => sum + score, -Math.abs(lane - r.x) * 2);

/** The lanes worth considering, given what is coming. */
const lanesFor = (r: Race, plan: Plan): readonly number[] => {
  const here = Math.floor(r.z / SEGMENT_LENGTH);
  const n = r.route.forks.findIndex((f) => f.start > here);
  const fork = r.route.forks[n];
  if (fork && fork.start - here < FORK_SIGHT) {
    const side = plan.sides?.[n] ?? (n % 2 === 0 ? "left" : "right");
    return side === "left" ? [-0.6] : [0.6];
  }
  if (ahead(r, BRIDGE_SIGHT).some((s) => s.zone === "bridge")) return [0];
  return LANES;
};

export const drive = (r: Race, plan: Plan = {}): Controls => {
  const target = lanesFor(r, plan).reduce((best, lane) =>
    laneScore(r, lane) > laneScore(r, best) ? lane : best
  );
  // Lean into bends so the buggy holds its line instead of drifting wide.
  const lean = segmentAt(r.route, r.z).curve * 0.04;
  const error = target + lean - r.x;
  const steer = Math.abs(error) < 0.04 ? 0 : error > 0 ? 1 : -1;
  return { throttle: r.speed < MAX_SPEED * (plan.pace ?? 1), brake: false, steer };
};
