import { describe, expect, it } from "vitest";
import { buildCourse } from "../../src/engine/course.ts";
import { saltpanSprint } from "../../src/engine/courses.ts";
import { elapsedSeconds, fraction, nextTarget } from "../../src/engine/progress.ts";
import { newRace } from "../../src/engine/race.ts";
import { SEGMENT_LENGTH } from "../../src/engine/rules.ts";

const race = newRace(buildCourse(saltpanSprint));
const at = (segment: number) => ({ ...race, z: segment * SEGMENT_LENGTH });

describe("progress", () => {
  it("points at each checkpoint in turn, then the finish", () => {
    expect(nextTarget(race)).toEqual({ kind: "checkpoint", metres: 3500 });
    expect(nextTarget(at(700))).toEqual({ kind: "checkpoint", metres: 3750 });
    expect(nextTarget(at(1450)).kind).toBe("finish");
    expect(nextTarget(at(1699)).metres).toBe(0);
  });

  it("measures how far through the course", () => {
    expect(fraction(race, 0)).toBe(0);
    expect(fraction(race, 1699 * SEGMENT_LENGTH)).toBe(1);
    expect(fraction(race, 1e9)).toBe(1);
  });

  it("counts the time taken", () => {
    expect(elapsedSeconds({ ...race, tick: 90 })).toBe(1.5);
  });
});
