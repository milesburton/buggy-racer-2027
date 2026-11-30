import { LANES, type Thing } from './course.ts';
import { type Controls, type Race, segmentAt } from './race.ts';
import { CAR_HALF_WIDTH, SEGMENT_LENGTH } from './rules.ts';

// A simple driver for the title-screen demo, and the tests' proof that a course can be finished.
// It looks a little way ahead, picks the lane with the least trouble (and the most flags), and
// steers towards it.

const LOOK_AHEAD = 30;

const blocks = (t: Thing) => t.kind !== 'flag' && t.kind !== 'log';

const laneScore = (r: Race, lane: number): number => {
  const from = Math.floor(r.z / SEGMENT_LENGTH) + 1;
  let score = -Math.abs(lane - r.x) * 2;
  for (let i = from; i < Math.min(from + LOOK_AHEAD, r.course.length); i++)
    for (const t of r.course.segments[i].things) {
      // Nearer trouble matters more than trouble further down the road.
      const nearness = 1 - (i - from) / LOOK_AHEAD;
      const reach = t.halfWidth + CAR_HALF_WIDTH + 0.05;
      // Close ahead, the whole sweep from here to the lane must be clear, not just the lane.
      const lo = Math.min(lane, r.x) - reach;
      const hi = Math.max(lane, r.x) + reach;
      if (i - from < 10 && blocks(t) && t.x > lo && t.x < hi) score -= 200 * nearness;
      if (Math.abs(lane - t.x) >= reach) continue;
      if (blocks(t)) score -= 20 + 100 * nearness;
      else if (t.kind === 'flag') score += 5;
    }
  return score;
};

export const drive = (r: Race): Controls => {
  const target = LANES.reduce((best, lane) =>
    laneScore(r, lane) > laneScore(r, best) ? lane : best,
  );
  // Lean into bends so the buggy holds its line instead of drifting wide.
  const lean = segmentAt(r.course, r.z).curve * 0.04;
  const error = target + lean - r.x;
  const steer = Math.abs(error) < 0.04 ? 0 : error > 0 ? 1 : -1;
  return { throttle: true, brake: false, steer };
};
