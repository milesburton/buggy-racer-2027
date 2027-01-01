import { describe, expect, it } from "vitest";
import { LOOP_LENGTH, PLAYER_Z } from "../../src/engine/rules.ts";
import { drawnBack, loopCamera, loopPose } from "../../src/render/loopcam.ts";

const SCREEN = { width: 320, height: 200, focal: 0.84 };
const REST = { x: 160, y: 188 };
const pose = (part: number) => loopPose(LOOP_LENGTH * part, 0, SCREEN, REST);

describe("watching a loop", () => {
  it("starts and ends behind the buggy, and draws back between", () => {
    expect([0, 0.5, 1, 1.05].map((p) => drawnBack(LOOP_LENGTH * p))).toEqual([0, 1, 0, 0]);
    expect(loopCamera(0, 0, SCREEN.focal).at.z).toBeCloseTo(-PLAYER_Z);
    expect(loopCamera(LOOP_LENGTH / 2, 0, SCREEN.focal)).toMatchObject({ pitch: 0 });
  });

  it("leaves the buggy in its usual place at either end", () => {
    for (const part of [0, 1]) {
      expect(pose(part)).toMatchObject({ x: REST.x, y: REST.y, scale: 1 });
      expect(pose(part).roll).toBeCloseTo(0);
    }
  });

  it("keeps the buggy on screen and turns it over with the track", () => {
    for (let part = 0; part <= 1; part += 0.02) {
      const p = pose(part);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(SCREEN.width);
      expect(p.y).toBeGreaterThan(30);
      expect(p.y).toBeLessThanOrEqual(SCREEN.height);
    }
    expect(Math.abs(pose(0.5).roll)).toBeCloseTo(Math.PI);
    expect(pose(0.25).roll).toBeCloseTo(-Math.PI / 2);
    expect(pose(0.25).x).toBeGreaterThan(REST.x);
    expect(pose(0.75).x).toBeLessThan(REST.x);
    expect(pose(0.5).y).toBeLessThan(pose(0.1).y);
  });
});
