import { describe, expect, it } from "vitest";
import { options } from "../../src/ui/options.ts";

describe("address options", () => {
  it("is a normal game by default", () => {
    expect(options("")).toEqual({ course: "", autopilot: null });
  });

  it("chooses a course, the branches and the pace", () => {
    expect(options("?course=redrock&autopilot=Lrx&pace=0.5")).toEqual({
      course: "redrock",
      autopilot: { sides: ["left", "right"], pace: 0.5 },
    });
    expect(options("?autopilot&pace=9").autopilot).toEqual({ sides: [], pace: 1 });
  });
});
