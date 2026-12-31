import { describe, expect, it } from "vitest";
import { buildCourse } from "../../src/engine/course.ts";
import { courseSpecs } from "../../src/engine/courses.ts";
import { IDLE } from "../../src/engine/race.ts";
import { act, courseOf, createSession, type Session, tick } from "../../src/ui/session.ts";

const courses = courseSpecs.map(buildCourse);
const fresh = (autopilot = false) => createSession(courses, {}, autopilot ? {} : null);
const DRIVE = { ...IDLE, throttle: true };

const ticks = (s: Session, n: number, controls = DRIVE): Session => {
  let q = s;
  for (let i = 0; i < n; i++) q = tick(q, controls);
  return q;
};
const untilOver = (s: Session, controls = DRIVE): Session => {
  let q = s;
  while (q.mode === "racing") q = tick(q, controls);
  return q;
};

describe("the title screen", () => {
  it("chooses a course, wrapping round", () => {
    expect(courseOf(act(fresh(), "next")).id).toBe("redrock");
    expect(courseOf(act(fresh(), "previous")).id).toBe("breakwater");
    expect(courseOf(act(fresh(), { course: 2 })).id).toBe("breakwater");
    expect(act(fresh(), { course: 7 }).selected).toBe(0);
    expect(act(fresh(), "quit").mode).toBe("title");
  });

  it("drives a demonstration that starts again when it ends", () => {
    const s = ticks(fresh(), 60);
    expect(s.race.z).toBeGreaterThan(0);
    const nearlyDone = { ...s, race: { ...s.race, timeTicks: 1 } };
    expect(tick(nearlyDone, IDLE).race.tick).toBe(0);
  });
});

describe("a race", () => {
  it("starts on the chosen course with a greeting that fades", () => {
    const s = act(act(fresh(), "next"), "confirm");
    expect(s.mode).toBe("racing");
    expect(s.race.course.id).toBe("redrock");
    expect(s.message).toBe("GO!");
    expect(ticks(s, 80).message).toBe("");
  });

  it("pauses, resumes, restarts and quits", () => {
    const s = ticks(act(fresh(), "confirm"), 60);
    const paused = act(s, "pause");
    expect(paused.mode).toBe("paused");
    expect(ticks(paused, 60).race).toBe(paused.race);
    expect(act(paused, "pause").mode).toBe("racing");
    expect(act(paused, "confirm").race).toBe(paused.race);
    expect(act(paused, "retry").race.tick).toBe(0);
    expect(act(paused, "quit").mode).toBe("title");
    expect(act(paused, "next")).toBe(paused);
    expect(act(s, "confirm")).toBe(s);
  });

  it("speaks up on events", () => {
    const s = act(fresh(true), "confirm");
    let q = s;
    while (q.message !== "EXTENDED TIME!" && q.mode === "racing") q = tick(q, IDLE);
    expect(q.message).toBe("EXTENDED TIME!");
  });

  it("ends in time up, keeps a new best and holds the result for a moment", () => {
    const over = untilOver(ticks(act(fresh(), "confirm"), 120), IDLE);
    expect(over.race.outcome).toBe("time-up");
    expect(over.newBest).toBe(true);
    expect(over.best["saltpan"]).toBe(over.race.score);
    expect(act(over, "confirm")).toBe(over);
    const later = ticks(over, 40);
    expect(act(later, "confirm").mode).toBe("title");
    expect(act(later, "quit").mode).toBe("title");
    expect(act(later, "retry").mode).toBe("racing");
    expect(act(later, "next")).toBe(later);
  });

  it("does not replace a better score", () => {
    const s = createSession(courses, { saltpan: 999_999 });
    const over = untilOver(ticks(act(s, "confirm"), 120), IDLE);
    expect(over.newBest).toBe(false);
    expect(over.best["saltpan"]).toBe(999_999);
  });

  it("never keeps an autopilot score", () => {
    const over = untilOver(act(fresh(true), "confirm"), IDLE);
    expect(over.race.outcome).toBe("finished");
    expect(over.newBest).toBe(false);
    expect(over.best).toEqual({});
  });
});
