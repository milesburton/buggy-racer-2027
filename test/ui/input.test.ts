import { describe, expect, it } from "vitest";
import { controlsFrom, keyAction, keyName, tapAction } from "../../src/ui/input.ts";

const keys = (...k: string[]) => new Set(k);

describe("driving controls", () => {
  it("reads arrows and WASD", () => {
    expect(controlsFrom(keys("ArrowUp", "a"), [])).toEqual({
      throttle: true,
      brake: false,
      steer: -1,
    });
    expect(controlsFrom(keys("s", "ArrowRight"), [])).toEqual({
      throttle: false,
      brake: true,
      steer: 1,
    });
    expect(controlsFrom(keys("a", "d"), []).steer).toBe(0);
  });

  it("drives while touched, steering from the outer thirds", () => {
    const finger = (x: number) => ({ x, y: 0.8 });
    expect(controlsFrom(keys(), [finger(0.1)])).toMatchObject({ throttle: true, steer: -1 });
    expect(controlsFrom(keys(), [finger(0.5)])).toMatchObject({ throttle: true, steer: 0 });
    expect(controlsFrom(keys(), [finger(0.9)])).toMatchObject({ throttle: true, steer: 1 });
    expect(controlsFrom(keys(), [finger(0.9), finger(0.1)])).toMatchObject({
      throttle: false,
      brake: true,
    });
  });

  it("does not drive from the pause button", () => {
    expect(controlsFrom(keys(), [{ x: 0.05, y: 0.1 }]).throttle).toBe(false);
  });
});

describe("menu actions", () => {
  it("names keys without caring about case", () => {
    expect(keyName("P")).toBe("p");
    expect(keyName("Enter")).toBe("Enter");
  });

  it("maps keys by screen", () => {
    expect(keyAction("Enter", "title")).toBe("confirm");
    expect(keyAction("2", "title")).toEqual({ course: 1 });
    expect(keyAction("P", "racing")).toBe("pause");
    expect(keyAction("Enter", "racing")).toBeUndefined();
    expect(keyAction("q", "paused")).toBe("quit");
    expect(keyAction("r", "over")).toBe("retry");
  });

  it("maps taps by screen", () => {
    const low = (x: number) => ({ x, y: 0.8 });
    const corner = { x: 0.05, y: 0.1 };
    expect(tapAction(low(0.1), "title")).toBe("previous");
    expect(tapAction(low(0.5), "title")).toBe("confirm");
    expect(tapAction(low(0.9), "title")).toBe("next");
    expect(tapAction(corner, "racing")).toBe("pause");
    expect(tapAction(low(0.5), "racing")).toBeUndefined();
    expect(tapAction(corner, "paused")).toBe("quit");
    expect(tapAction(low(0.5), "paused")).toBe("confirm");
    expect(tapAction(low(0.2), "over")).toBe("retry");
    expect(tapAction(low(0.8), "over")).toBe("quit");
  });
});
