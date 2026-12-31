import { describe, expect, it } from "vitest";
import { drive } from "../../src/engine/autopilot.ts";
import { buildCourse, LANES } from "../../src/engine/course.ts";
import { courseSpecs, saltpanSprint } from "../../src/engine/courses.ts";
import { type Event, newRace, type Race, step } from "../../src/engine/race.ts";

const autopilotRun = (start: Race) => {
  let race = start;
  const events: Event[] = [];
  while (race.outcome === "racing") {
    race = step(race, drive(race));
    events.push(...race.events);
  }
  return { race, events };
};

describe("the courses", () => {
  it("are three, with their own names and ids", () => {
    expect(new Set(courseSpecs.map((c) => c.id)).size).toBe(3);
    expect(new Set(courseSpecs.map((c) => c.name)).size).toBe(3);
  });

  it("are built the same every time, and differently from another seed", () => {
    expect(buildCourse(saltpanSprint)).toEqual(buildCourse(saltpanSprint));
    expect(buildCourse({ ...saltpanSprint, seed: 1 }).segments).not.toEqual(
      buildCourse(saltpanSprint).segments
    );
  });

  for (const spec of courseSpecs) {
    const course = buildCourse(spec);

    it(`${spec.name} always leaves a lane clear`, () => {
      for (const s of course.segments) {
        const blocking = s.things.filter((t) => t.kind !== "flag" && t.kind !== "log");
        const free = LANES.filter((l) => blocking.every((t) => Math.abs(t.x - l) > t.halfWidth));
        expect(free.length).toBeGreaterThan(0);
      }
    });

    it(`${spec.name} can be finished by the autopilot without crashing`, () => {
      const { race, events } = autopilotRun(newRace(course));
      expect(race.outcome).toBe("finished");
      expect(events).not.toContain("crash");
      expect(events.filter((e) => e === "checkpoint")).toHaveLength(spec.checkpoints.length);
      expect(race.flags).toBeGreaterThan(10);
    });
  }
});
