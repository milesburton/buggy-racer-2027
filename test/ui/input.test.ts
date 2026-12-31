import { describe, expect, it } from "vitest";
import {
  controlsFrom,
  keyAction,
  keyName,
  padsFor,
  pressedPads,
  tapAction,
} from "../../src/ui/input.ts";
import type { Pad } from "../../src/ui/pads.ts";

const keys = (...k: string[]) => new Set(k);
const pads = (...p: Pad[]) => new Set(p);

describe("driving controls", () => {
  it("reads arrows and WASD", () => {
    expect(controlsFrom(keys("ArrowUp", "a"), pads())).toEqual({
      throttle: true,
      brake: false,
      steer: -1,
    });
    expect(controlsFrom(keys("s", "ArrowRight"), pads())).toEqual({
      throttle: false,
      brake: true,
      steer: 1,
    });
    expect(controlsFrom(keys("a", "d"), pads()).steer).toBe(0);
  });

  it("reads the wheel and pedals together", () => {
    expect(controlsFrom(keys(), pads("gas", "left"))).toEqual({
      throttle: true,
      brake: false,
      steer: -1,
    });
    expect(controlsFrom(keys(), pads("gas", "brake", "right"))).toMatchObject({
      brake: true,
      steer: 1,
    });
    expect(controlsFrom(keys(), pads("left", "right")).steer).toBe(0);
    expect(controlsFrom(keys("d"), pads("left")).steer).toBe(0);
  });

  it("lights pads for keys and fingers alike", () => {
    expect([...pressedPads(keys("w"), pads("left"))]).toEqual(["left", "gas"]);
    expect([...padsFor({ throttle: true, brake: false, steer: 1 })]).toEqual(["right", "gas"]);
    expect([...padsFor({ throttle: false, brake: true, steer: -1 })]).toEqual(["left", "brake"]);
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
    expect(tapAction(corner, "racing")).toBeUndefined();
    expect(tapAction(low(0.5), "racing")).toBeUndefined();
    expect(tapAction(corner, "paused")).toBe("confirm");
    expect(tapAction(low(0.5), "paused")).toBe("confirm");
    expect(tapAction(low(0.2), "over")).toBe("retry");
    expect(tapAction(low(0.8), "over")).toBe("quit");
  });
});
