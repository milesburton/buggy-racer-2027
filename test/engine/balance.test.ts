import { describe, expect, it } from "vitest";
import { drive } from "../../src/engine/autopilot.ts";
import { buildCourse, type Course } from "../../src/engine/course.ts";
import { courseSpecs } from "../../src/engine/courses.ts";
import { newRace, step } from "../../src/engine/race.ts";
import type { Side } from "../../src/engine/route.ts";

const scoreBy = (course: Course, sides: readonly Side[]): number => {
  let race = newRace(course);
  while (race.outcome === "racing") race = step(race, drive(race, { sides }));
  return race.score;
};

const ROUTES: readonly (readonly Side[])[] = [
  ["left", "left"],
  ["left", "right"],
  ["right", "left"],
  ["right", "right"],
];

describe("branch rewards", () => {
  for (const spec of courseSpecs) {
    it(`no route through ${spec.name} is worth much more than another`, () => {
      const scores = ROUTES.map((sides) => scoreBy(buildCourse(spec), sides));
      expect(Math.max(...scores) / Math.min(...scores)).toBeLessThan(1.12);
    });
  }
});
