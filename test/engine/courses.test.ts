import { describe, expect, it } from "vitest";
import { drive, type Plan } from "../../src/engine/autopilot.ts";
import { buildCourse, JUMP_CLEARANCE, LANES } from "../../src/engine/course.ts";
import { courseSpecs, saltpanSprint } from "../../src/engine/courses.ts";
import { type Event, newRace, type Race, step } from "../../src/engine/race.ts";
import { buildRoute, type Route, type Side } from "../../src/engine/route.ts";
import { LOOP_LENGTH, MAX_SPEED, SEGMENT_LENGTH } from "../../src/engine/rules.ts";

const autopilotRun = (start: Race, plan: Plan) => {
  let race = start;
  const events: Event[] = [];
  while (race.outcome === "racing") {
    race = step(race, drive(race, plan));
    events.push(...race.events);
  }
  return { race, events };
};

const EVERY_WAY: readonly (readonly Side[])[] = [
  ["left", "left"],
  ["left", "right"],
  ["right", "left"],
  ["right", "right"],
];

/** A realistic average, with room for a crash on top. */
const PACE = MAX_SPEED * 0.7;
const SPARE_SECONDS = 4;

const loops = (route: Route) => route.segments.filter((s) => s.loop).length;

describe("the courses", () => {
  it("are three, with their own names and ids", () => {
    expect(new Set(courseSpecs.map((c) => c.id)).size).toBe(3);
    expect(new Set(courseSpecs.map((c) => c.name)).size).toBe(3);
  });

  it("are built the same every time, and differently from another seed", () => {
    expect(buildCourse(saltpanSprint)).toEqual(buildCourse(saltpanSprint));
    expect(buildCourse({ ...saltpanSprint, seed: 1 })).not.toEqual(buildCourse(saltpanSprint));
  });

  for (const spec of courseSpecs) {
    const course = buildCourse(spec);
    const routes = EVERY_WAY.map((sides) => ({ sides, route: buildRoute(course, sides) }));
    const forks = routes[0]!.route.forks;

    it(`${spec.name} has two forks, with branches that differ, and a loop`, () => {
      expect(forks).toHaveLength(2);
      for (const f of forks) {
        expect(f.end - f.start).not.toBe(f.other.length);
        expect(f.labels[0]).not.toBe(f.labels[1]);
      }
      expect(Math.max(...routes.map((r) => loops(r.route)))).toBeGreaterThan(0);
    });

    for (const { sides, route } of routes) {
      const name = `${spec.name} going ${sides.join(" then ")}`;

      it(`${name}: leaves a way through everywhere`, () => {
        for (const s of route.segments) {
          const blocking = s.things.filter((t) => t.kind === "rock" || t.kind === "boulder");
          const free = LANES.filter((l) => blocking.every((t) => Math.abs(t.x - l) > t.halfWidth));
          expect(free.length).toBeGreaterThan(0);
        }
      });

      it(`${name}: puts nothing within a jump of a log`, () => {
        const laid = route.segments.filter((s) => s.things.some((t) => Math.abs(t.x) <= 1));
        for (const [i, s] of laid.entries())
          if (s.things.some((t) => t.kind === "log")) {
            const gap = (laid[i + 1]?.index ?? Infinity) - s.index;
            expect(gap).toBeGreaterThanOrEqual(JUMP_CLEARANCE);
          }
      });

      for (const pace of [1, 0.75])
        it(`${name}: is finished by the autopilot at pace ${pace}, unscathed`, () => {
          const { race, events } = autopilotRun(newRace(course), { sides, pace });
          expect(race.outcome).toBe("finished");
          expect(events).not.toContain("crash");
          expect(events.filter((e) => e === "loop-done")).toHaveLength(loops(race.route));
          expect(race.route.forks.map((f) => f.side)).toEqual(sides);
        });

      it(`${name}: has a beatable clock`, () => {
        const marks = route.segments.filter((s) => s.checkpoint || s.finish);
        for (const [k, mark] of marks.entries()) {
          const looped = route.segments.filter((s) => s.loop && s.index < mark.index).length;
          const seconds = (mark.index * SEGMENT_LENGTH + looped * LOOP_LENGTH) / PACE;
          const allowed = spec.startSeconds + k * spec.bonusSeconds;
          expect(allowed - seconds).toBeGreaterThan(SPARE_SECONDS);
        }
      });
    }
  }
});
