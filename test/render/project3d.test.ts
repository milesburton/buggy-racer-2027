import { describe, expect, it } from "vitest";
import { LOOP_LENGTH, LOOP_RADIUS } from "../../src/engine/rules.ts";
import { clipNear, NEAR, pitchAt, toView, trackAt, upAt } from "../../src/render/project3d.ts";

describe("the loop's track", () => {
  it("runs flat into the ring, over the top and out again", () => {
    expect(trackAt(-500)).toEqual({ x: 0, y: 0, z: -500 });
    expect(trackAt(LOOP_LENGTH / 2).y).toBeCloseTo(2 * LOOP_RADIUS);
    expect(trackAt(LOOP_LENGTH / 4).x).toBeGreaterThan(0);
    expect(trackAt(LOOP_LENGTH + 500)).toEqual({ x: 0, y: 0, z: 500 });
    expect(pitchAt(0)).toBe(0);
    expect(pitchAt(LOOP_LENGTH / 2)).toBeCloseTo(Math.PI);
    expect(pitchAt(LOOP_LENGTH + 1)).toBe(0);
  });

  it("points the driving surface at the middle of the ring", () => {
    expect(upAt(0).y).toBe(1);
    expect(upAt(Math.PI).y).toBeCloseTo(-1);
  });
});

describe("the camera", () => {
  it("sees what is ahead, above when level and below when tipped right back", () => {
    const level = { at: { x: 0, y: 1000, z: 0 }, pitch: 0 };
    expect(toView(level, { x: 5, y: 1000, z: 300 })).toEqual({ x: 5, y: 0, z: 300 });
    const up = toView({ ...level, pitch: Math.PI / 2 }, { x: 0, y: 2000, z: 0 });
    expect(up.z).toBeCloseTo(1000);
  });

  it("cuts off what is behind", () => {
    const behind = { x: 0, y: 0, z: -100 };
    const ahead = { x: 100, y: 0, z: 1000 };
    expect(clipNear([behind, behind, behind])).toEqual([]);
    const cut = clipNear([behind, ahead, { ...ahead, x: -100 }]);
    expect(cut).toHaveLength(4);
    for (const p of cut) expect(p.z).toBeGreaterThanOrEqual(NEAR);
  });
});
