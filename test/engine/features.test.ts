import { describe, expect, it } from "vitest";
import type { Thing } from "../../src/engine/course.ts";
import {
  type Controls,
  type Event,
  IDLE,
  loopReach,
  newRace,
  type Race,
  step,
} from "../../src/engine/race.ts";
import { buildRoute } from "../../src/engine/route.ts";
import {
  BRIDGE_BONUS,
  JUMP_POINTS,
  LOOP_BONUS,
  SPLASH_POINTS,
  STEER_RAMP_TICKS,
  TUNNEL_BONUS,
  LOOP_LENGTH,
  MAX_SPEED,
  SEGMENT_LENGTH,
  TUNNEL_EDGE,
  WATER_DRAG,
} from "../../src/engine/rules.ts";
import { course, stretch, testCourse } from "./support.ts";

const FLOOR: Controls = { throttle: true, brake: false, steer: 0 };
const LEFT: Controls = { ...FLOOR, steer: -1 };
const RIGHT: Controls = { ...FLOOR, steer: 1 };

const run = (start: Race, ticks: number, controls: Controls = FLOOR) => {
  let race = start;
  const events: Event[] = [];
  for (let i = 0; i < ticks && race.outcome === "racing"; i++) {
    race = step(race, controls);
    events.push(...race.events);
  }
  return { race, events };
};

const atSpeed = (r: Race, speed = MAX_SPEED): Race => ({ ...r, speed });

describe("forks", () => {
  const forked = course([
    { road: stretch(50) },
    {
      fork: [stretch(100, {}, () => ({}), 0, "SHORT"), stretch(160, {}, () => ({}), 0, "LONG")],
    },
    { road: stretch(50, {}, (i) => ({ finish: i === 49 })) },
  ]);

  it("lays the chosen branches end to end", () => {
    const left = buildRoute(forked);
    const right = buildRoute(forked, ["right"]);
    expect(left.length).toBe(200);
    expect(right.length).toBe(260);
    expect(right.segments.map((s) => s.index)).toEqual([...Array(260).keys()]);
    expect(right.forks[0]).toMatchObject({
      start: 50,
      end: 210,
      side: "right",
      labels: ["SHORT", "LONG"],
    });
    expect(left.forks[0]!.other).toHaveLength(160);
  });

  it("follows the side the buggy is on, and keeps to it once past the fork", () => {
    const start = atSpeed(newRace(forked));
    const steered = run(start, 12, RIGHT).race;
    expect(steered.route.forks[0]!.side).toBe("right");
    const back = run(steered, 30, LEFT).race;
    expect(back.route.forks[0]!.side).toBe("left");
    const past = run(run(start, 12, RIGHT).race, 65).race;
    expect(past.z).toBeGreaterThan(60 * SEGMENT_LENGTH);
    expect(run(past, 25, LEFT).race.route.forks[0]!.side).toBe("right");
  });
});

describe("loops", () => {
  const looped = testCourse({}, 400, 0, (i) => ({ loop: i === 30 }));
  const ticks = Math.ceil((LOOP_LENGTH / MAX_SPEED) * 60);

  it("carries a fast buggy round and pays a bonus", () => {
    const entry = run(atSpeed(newRace(looped)), 34);
    expect(entry.events).toContain("loop");
    expect(entry.race.loop).toMatchObject({ made: true });
    expect(entry.race.z).toBe(30 * SEGMENT_LENGTH);
    const round = run(entry.race, ticks, IDLE);
    expect(round.events).toContain("loop-done");
    expect(round.race.loop).toBeNull();
    expect(round.race.loopedAt).toBe(30);
    expect(round.race.speed).toBeGreaterThan(MAX_SPEED * 0.9);
    expect(round.race.score - entry.race.score).toBeGreaterThanOrEqual(LOOP_BONUS);
    expect(run(round.race, 30).events).not.toContain("loop");
  });

  it("drops a slow one, which carries on past the loop", () => {
    const slow = atSpeed(newRace(looped), MAX_SPEED * 0.3);
    const entry = run(slow, 90);
    expect(entry.events).toContain("loop");
    const fallen = run(entry.race, 400, IDLE);
    expect(fallen.events).toContain("loop-fail");
    expect(fallen.events).not.toContain("loop-done");
    expect(fallen.race.speed).toBe(0);
    const later = run(fallen.race, 240);
    expect(later.events).not.toContain("loop");
    expect(later.race.fell).toBe(false);
    expect(later.race.z).toBeGreaterThan(40 * SEGMENT_LENGTH);
  });

  it("lets a faster buggy climb further before it falls", () => {
    expect(loopReach(MAX_SPEED * 0.5)).toBeGreaterThan(loopReach(MAX_SPEED * 0.2));
    expect(loopReach(0)).toBeGreaterThan(0);
  });

  it("still counts the clock down", () => {
    const entry = run(atSpeed(newRace(looped)), 34).race;
    const nearly = { ...entry, timeTicks: 3 };
    expect(run(nearly, 10).race.outcome).toBe("time-up");
  });
});

const at = (segment: number, ...things: Thing[]) => testCourse({ [segment]: things });

describe("obstacles", () => {
  const gate = (x = 0): Thing => ({ kind: "gate", x, halfWidth: 0.3 });

  it("pays more for each gate in a row, and starts again after a miss", () => {
    const chain = testCourse({ 10: [gate()], 20: [gate()], 30: [gate(0.6)], 40: [gate()] });
    const two = run(atSpeed(newRace(chain)), 24).race;
    expect(two.combo).toBe(2);
    const missed = run(two, 10).race;
    expect(missed.combo).toBe(0);
    const again = run(missed, 10);
    expect(again.race.combo).toBe(1);
    expect(again.events).toContain("gate");
  });

  it("slows in water", () => {
    const wet = run(atSpeed(newRace(at(10, { kind: "water", x: 0, halfWidth: 0.3 }))), 12);
    expect(wet.events).toContain("splash");
    expect(wet.race.speed).toBeLessThan(MAX_SPEED * (WATER_DRAG + 0.2));
    expect(wet.race.splashTicks).toBeGreaterThan(0);
  });

  it("goes up on two wheels off a side ramp, for points", () => {
    const up = run(atSpeed(newRace(at(10, { kind: "kicker", x: 0, halfWidth: 0.16 }))), 12);
    expect(up.events).toContain("two-wheels");
    expect(up.race.tipTicks).toBeGreaterThan(60);
  });

  it("jumps clear of water and side ramps", () => {
    const course = testCourse({
      10: [{ kind: "log", x: 0, halfWidth: 0.42 }],
      18: [
        { kind: "water", x: 0, halfWidth: 0.3 },
        { kind: "kicker", x: 0, halfWidth: 0.16 },
      ],
    });
    const { events } = run(atSpeed(newRace(course)), 80);
    expect(events).not.toContain("splash");
    expect(events).not.toContain("two-wheels");
  });

  it("drops off the side of a bridge and is put back in the middle", () => {
    const bridge = testCourse({}, 400, 0, (i) => (i >= 10 ? { zone: "bridge", width: 0.55 } : {}));
    const over = run(atSpeed(newRace(bridge)), 40, RIGHT);
    expect(over.events).toContain("fall");
    expect(over.events).toContain("crash");
    expect(over.race.x).toBe(0);
    expect(run(atSpeed(newRace(bridge)), 40).events).not.toContain("fall");
  });

  it("scrapes along a tunnel wall without leaving it", () => {
    const tunnel = testCourse({}, 400, 0, () => ({ zone: "tunnel" }));
    const scraped = run(atSpeed(newRace(tunnel)), 60, RIGHT).race;
    expect(scraped.x).toBe(TUNNEL_EDGE);
    expect(scraped.speed).toBeLessThan(MAX_SPEED);
  });
});

describe("handling", () => {
  const start = atSpeed(newRace(testCourse()));

  it("winds the wheel on over a few ticks, and lets it spring back", () => {
    const tap = run(start, 1, RIGHT).race;
    const held = run(start, STEER_RAMP_TICKS + 1, RIGHT).race;
    expect(tap.wheel).toBeCloseTo(1 / STEER_RAMP_TICKS);
    expect(held.wheel).toBe(1);
    expect(run(held, 1).race.wheel).toBe(0);
    expect(run(held, 1, LEFT).race.wheel).toBeCloseTo(-1 / STEER_RAMP_TICKS);
  });

  it("steers fully well short of top speed", () => {
    const moved = (speed: number) => {
      const wound = { ...atSpeed(newRace(testCourse()), speed), wheel: 1 };
      return run(wound, 1, RIGHT).race.x;
    };
    expect(moved(MAX_SPEED * 0.7)).toBeCloseTo(moved(MAX_SPEED));
    expect(moved(MAX_SPEED * 0.25)).toBeLessThan(moved(MAX_SPEED) / 2);
  });
});

describe("bonuses", () => {
  const zoned = (zone: "tunnel" | "bridge") =>
    testCourse({}, 400, 0, (i) => (i >= 10 && i < 20 ? { zone } : {}));

  it("pays for leaving a tunnel or bridge cleanly", () => {
    const tunnel = run(atSpeed(newRace(zoned("tunnel"))), 30);
    const bridge = run(atSpeed(newRace(zoned("bridge"))), 30);
    expect(tunnel.events).toContain("tunnel-clear");
    expect(bridge.events).toContain("bridge-clear");
    expect(tunnel.race.score - bridge.race.score).toBe(TUNNEL_BONUS - BRIDGE_BONUS);
  });

  it("pays nothing for a tunnel scraped on the way", () => {
    const wide = { ...atSpeed(newRace(zoned("tunnel"))), x: 2 };
    expect(run(wide, 30).events).not.toContain("tunnel-clear");
  });

  it("pays for jumping a log and for splashing through water", () => {
    const hit = (kind: "log" | "water") =>
      run(atSpeed(newRace(testCourse({ 10: [{ kind, x: 0, halfWidth: 0.4 }] }))), 20).race.score;
    const plain = run(atSpeed(newRace(testCourse())), 20).race.score;
    expect(hit("log") - plain).toBe(JUMP_POINTS);
    // The water also slows the buggy, so it covers a segment or two less.
    expect(hit("water") - plain).toBeGreaterThan(SPLASH_POINTS - 100);
  });
});
