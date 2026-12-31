import { describe, expect, it } from "vitest";
import { buildCourse } from "../../src/engine/course.ts";
import { saltpanSprint } from "../../src/engine/courses.ts";
import {
  elapsedSeconds,
  forkAhead,
  fraction,
  loopAhead,
  nextTarget,
} from "../../src/engine/progress.ts";
import { newRace } from "../../src/engine/race.ts";
import { SEGMENT_LENGTH } from "../../src/engine/rules.ts";

const race = newRace(buildCourse(saltpanSprint));
/** A segment is 200 units and a metre 220. */
const metres = (segments: number) => Math.round((segments * 200) / 220);
const at = (segment: number) => ({ ...race, z: segment * SEGMENT_LENGTH });

describe("progress", () => {
  it("points at each checkpoint in turn, then the finish", () => {
    const [first, second] = race.route.segments.filter((s) => s.checkpoint);
    expect(nextTarget(race)).toEqual({ kind: "checkpoint", metres: metres(first!.index) });
    expect(nextTarget(at(first!.index)).metres).toBe(metres(second!.index - first!.index));
    expect(nextTarget(at(second!.index)).kind).toBe("finish");
    expect(nextTarget(at(race.route.length - 1)).metres).toBe(0);
  });

  it("measures how far through the course", () => {
    expect(fraction(race, 0)).toBe(0);
    expect(fraction(race, (race.route.length - 1) * SEGMENT_LENGTH)).toBe(1);
    expect(fraction(race, 1e9)).toBe(1);
  });

  it("counts the time taken", () => {
    expect(elapsedSeconds({ ...race, tick: 90 })).toBe(1.5);
  });
});

describe("warnings", () => {
  it("announce a fork as it comes up, then a loop", () => {
    const fork = race.route.forks[0]!;
    expect(forkAhead(race)).toBeUndefined();
    expect(forkAhead(at(fork.start - 100))).toBe(fork);
    expect(forkAhead(at(fork.start))).toBeUndefined();
    const loop = race.route.segments.find((s) => s.loop)!;
    expect(loopAhead(at(loop.index - 50))).toBe(true);
    expect(loopAhead(at(loop.index + 1))).toBe(false);
  });
});
