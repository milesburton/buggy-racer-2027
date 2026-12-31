import { describe, expect, it } from "vitest";
import { lettering, WHEEL_PARTS, wheelPart } from "../../src/ui/pixels.ts";

describe("cabinet pixels", () => {
  it("writes words in the game's font", () => {
    expect(lettering("GO").width).toBe(7);
    expect(lettering(".").d).toBe("M1 4h1v1h-1z");
    expect(lettering(" .").d).toBe("M5 4h1v1h-1z");
    expect(lettering("").d).toBe("");
  });

  it("draws every part of the wheel", () => {
    for (const part of WHEEL_PARTS) expect(wheelPart(part).length).toBeGreaterThan(0);
  });
});
