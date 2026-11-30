import { describe, expect, it } from 'vitest';
import { drive } from './autopilot.ts';
import { buildCourse, type Course, type CourseSpec, saltpanSprint, type Thing } from './course.ts';
import { type Controls, IDLE, newRace, type Race, secondsLeft, step } from './race.ts';
import { FLAG_POINTS, MAX_SPEED, OFF_ROAD_LIMIT, SEGMENT_LENGTH, START_SECONDS } from './rules.ts';

const FLOOR: Controls = { throttle: true, brake: false, steer: 0 };

/** A flat, straight course with chosen things at chosen segments. */
const testCourse = (things: Record<number, Thing[]> = {}, length = 400, curve = 0): Course => ({
  name: 'test',
  length,
  segments: Array.from({ length }, (_, index) => ({
    index,
    curve,
    y: 0,
    things: things[index] ?? [],
    checkpoint: index === 200,
    finish: index === length - 1,
  })),
});

const run = (r: Race, ticks: number, c: Controls | ((r: Race) => Controls) = FLOOR) => {
  let q = r;
  const events: string[] = [];
  for (let i = 0; i < ticks && q.outcome === 'racing'; i++) {
    q = step(q, typeof c === 'function' ? c(q) : c);
    events.push(...q.events);
  }
  return { race: q, events };
};

/** Starts the race already moving at full speed. */
const atSpeed = (course: Course): Race => ({ ...newRace(course), speed: MAX_SPEED });

describe('driving', () => {
  it('accelerates to top speed and coasts down again', () => {
    const fast = run(newRace(testCourse()), 300).race;
    expect(fast.speed).toBe(MAX_SPEED);
    expect(run(fast, 60, IDLE).race.speed).toBeLessThan(MAX_SPEED);
    expect(run(fast, 120, { ...IDLE, brake: true }).race.speed).toBe(0);
  });

  it('steers, and bogs down off the road', () => {
    const r = atSpeed(testCourse());
    const steered = run(r, 30, { ...FLOOR, steer: 1 }).race;
    expect(steered.x).toBeGreaterThan(1);
    const bogged = run(steered, 120, { ...FLOOR, steer: 1 }).race;
    expect(bogged.speed).toBe(OFF_ROAD_LIMIT);
  });

  it('is pushed outwards on a bend', () => {
    const r = run(atSpeed(testCourse({}, 400, 3)), 60).race;
    expect(r.x).toBeLessThan(-0.3);
  });
});

describe('things on the road', () => {
  it('collects a flag once, and a run of five colours earns a bonus', () => {
    const flags: Record<number, Thing[]> = {};
    for (let c = 0; c < 5; c++)
      flags[20 + c * 10] = [{ kind: 'flag', x: 0, halfWidth: 0.1, colour: c as 0 }];
    const { race, events } = run(atSpeed(testCourse(flags)), 90);
    expect(race.flags).toBe(5);
    expect(events.filter((e) => e === 'flag')).toHaveLength(5);
    expect(events).toContain('flag-run');
    expect(race.score).toBeGreaterThan(5 * FLAG_POINTS + 2000);
  });

  it('crashes into a boulder, stops, then carries on', () => {
    const course = testCourse({ 10: [{ kind: 'boulder', x: 0, halfWidth: 0.26 }] });
    const { race, events } = run(atSpeed(course), 20);
    expect(events).toContain('crash');
    expect(race.speed).toBe(0);
    const later = run(race, 200).race;
    expect(later.crashTicks).toBe(0);
    expect(later.speed).toBeGreaterThan(0);
  });

  it('misses a boulder in another lane', () => {
    const course = testCourse({ 10: [{ kind: 'boulder', x: 0.6, halfWidth: 0.26 }] });
    expect(run(atSpeed(course), 20).events).not.toContain('crash');
  });

  it('tips onto two wheels on a rock, and crashes on a second rock while tipped', () => {
    const rock = (): Thing[] => [{ kind: 'rock', x: 0, halfWidth: 0.14 }];
    const one = run(atSpeed(testCourse({ 10: rock() })), 20);
    expect(one.events).toContain('tip');
    expect(one.events).not.toContain('crash');
    const two = run(atSpeed(testCourse({ 10: rock(), 20: rock() })), 30);
    expect(two.events).toContain('crash');
  });

  it('jumps a log and sails over a rock beyond it', () => {
    const course = testCourse({
      10: [{ kind: 'log', x: 0, halfWidth: 0.42 }],
      18: [{ kind: 'rock', x: 0, halfWidth: 0.14 }],
    });
    const { events } = run(atSpeed(course), 80);
    expect(events).toContain('jump');
    expect(events).toContain('land');
    expect(events).not.toContain('tip');
  });
});

describe('time', () => {
  it('adds time at a checkpoint', () => {
    const { race, events } = run(atSpeed(testCourse()), 240);
    expect(events).toContain('checkpoint');
    expect(secondsLeft(race)).toBeGreaterThan(START_SECONDS);
  });

  it('runs out if you sit still', () => {
    const { race, events } = run(newRace(testCourse()), 60 * (START_SECONDS + 1), IDLE);
    expect(race.outcome).toBe('time-up');
    expect(events).toContain('time-up');
    expect(step(race, FLOOR).z).toBe(race.z);
  });

  it('finishes at the end of the course with a time bonus', () => {
    const { race, events } = run(atSpeed(testCourse()), 3000);
    expect(race.outcome).toBe('finished');
    expect(events).toContain('finish');
    expect(race.z).toBe((race.course.length - 1) * SEGMENT_LENGTH);
  });
});

describe('Saltpan Sprint', () => {
  const course = buildCourse(saltpanSprint);

  it('always leaves a lane clear of crashes', () => {
    for (const s of course.segments) {
      const onRoad = s.things.filter((t) => Math.abs(t.x) <= 1 && t.kind !== 'flag');
      expect(onRoad.length).toBeLessThan(3);
    }
  });

  it('can be finished by the autopilot without crashing, with time to spare', () => {
    const { race, events } = run(newRace(course), 60 * 200, drive);
    expect(race.outcome).toBe('finished');
    expect(events).not.toContain('crash');
    expect(race.flags).toBeGreaterThan(10);
  });

  it('is built the same every time', () => {
    const again = buildCourse(saltpanSprint);
    expect(again.segments).toEqual(course.segments);
    const other: CourseSpec = { ...saltpanSprint, seed: 1 };
    expect(buildCourse(other).segments).not.toEqual(course.segments);
  });
});
