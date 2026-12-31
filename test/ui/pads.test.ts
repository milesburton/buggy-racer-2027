import { describe, expect, it } from "vitest";
import {
  heldPads,
  isPad,
  LAMPS,
  NO_PRESSES,
  padAction,
  padLabel,
  PADS,
  press,
  release,
} from "../../src/ui/pads.ts";

describe("presses", () => {
  it("holds a pad for each finger until it lifts", () => {
    const two = press(press(NO_PRESSES, 1, "gas"), 2, "left");
    expect([...heldPads(two)]).toEqual(["gas", "left"]);
    expect([...heldPads(release(two, 1))]).toEqual(["left"]);
    expect(NO_PRESSES.size).toBe(0);
  });

  it("follows a finger as it slides across and off the rocker", () => {
    const on = press(NO_PRESSES, 1, "left");
    expect([...heldPads(press(on, 1, "right"))]).toEqual(["right"]);
    const off = press(on, 1, undefined);
    expect(heldPads(off).size).toBe(0);
    expect(off.has(1)).toBe(true);
  });

  it("keeps a pad down while a second finger is still on it", () => {
    const both = press(press(NO_PRESSES, 1, "gas"), "key: ", "gas");
    expect(heldPads(release(both, 1)).has("gas")).toBe(true);
  });

  it("knows its pads", () => {
    expect(PADS.every(isPad)).toBe(true);
    expect(isPad("horn")).toBe(false);
    expect(isPad(undefined)).toBe(false);
  });
});

describe("pads in the menus", () => {
  it("chooses with the wheel and starts with GO, on the title only", () => {
    expect(PADS.map((p) => padAction(p, "title"))).toEqual([
      "previous",
      "next",
      undefined,
      "confirm",
    ]);
    for (const mode of ["racing", "paused", "over"] as const)
      expect(PADS.map((p) => padAction(p, mode)).filter(Boolean)).toEqual([]);
  });

  it("names each pad for what it does now", () => {
    expect(padLabel("left", "title")).toBe("Previous course");
    expect(padLabel("left", "racing")).toBe("Steer left");
  });

  it("offers buttons that suit each screen", () => {
    expect(LAMPS.title.map((l) => l.action)).toEqual(["confirm"]);
    expect(LAMPS.racing.map((l) => l.action)).toEqual(["pause"]);
    expect(LAMPS.paused.map((l) => l.action)).toEqual(["pause", "retry", "quit"]);
    expect(LAMPS.over.map((l) => l.action)).toEqual(["retry", "quit"]);
  });
});
