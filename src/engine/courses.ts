import type { CourseSpec, Section } from "./course.ts";
import { CHECKPOINT_BONUS_SECONDS, START_SECONDS } from "./rules.ts";

const s = (length: number, curve: number, hill: number): Section => ({ length, curve, hill });

/** Out across a salt flat, up through red canyons, and down to the coast. */
export const saltpanSprint: CourseSpec = {
  id: "saltpan",
  name: "Saltpan Sprint",
  theme: "saltpan",
  seed: 2027,
  calm: 40,
  checkpoints: [700, 1450],
  startSeconds: START_SECONDS,
  bonusSeconds: CHECKPOINT_BONUS_SECONDS,
  scenery: ["tree", "cactus", "cactus", "tree", "sign"],
  sections: [
    s(120, 0, 0),
    s(90, 2, 600),
    s(80, 0, -600),
    s(110, -3, 0),
    s(70, 0, 1200),
    s(60, 1.5, -400),
    s(100, 0, -800),
    s(90, -2, 300),
    s(120, 3.5, 0),
    s(80, 0, -300),
    s(100, -2.5, 900),
    s(60, 0, -900),
    s(110, 2, 0),
    s(90, -1.5, 500),
    s(120, 0, -500),
    s(100, 3, 0),
    s(80, -3, 700),
    s(120, 0, -700),
  ],
};

/** Steep, twisting canyon road with a tighter clock. */
const redrockClimb: CourseSpec = {
  id: "redrock",
  name: "Redrock Climb",
  theme: "canyon",
  seed: 1986,
  calm: 40,
  checkpoints: [650, 1300],
  startSeconds: 22,
  bonusSeconds: 15,
  scenery: ["cactus", "cactus", "cactus", "sign", "boulder"],
  sections: [
    s(110, 0, 300),
    s(80, -3, 900),
    s(60, 3, 500),
    s(90, 0, -1100),
    s(100, 4, 800),
    s(70, -4, 600),
    s(60, 0, 1200),
    s(80, 2.5, -900),
    s(100, -3.5, -900),
    s(90, 0, 1400),
    s(80, 4, 0),
    s(80, -2, 700),
    s(70, 0, -1600),
    s(110, -4, 400),
    s(90, 3, 900),
    s(100, 0, -700),
    s(70, 3.5, -600),
    s(70, -3.5, 500),
    s(140, 0, -2000),
  ],
};

/** A long run by the sea: sweeping bends, gentle swells and the tightest clock. */
const breakwaterDash: CourseSpec = {
  id: "breakwater",
  name: "Breakwater Dash",
  theme: "coast",
  seed: 1995,
  calm: 40,
  checkpoints: [600, 1200, 1800],
  startSeconds: 18,
  bonusSeconds: 13,
  scenery: ["tree", "tree", "tree", "sign"],
  sections: [
    s(140, 0, 0),
    s(160, 2.5, 200),
    s(60, 0, -200),
    s(140, -2.5, 300),
    s(80, 0, -300),
    s(180, 4.5, 0),
    s(60, 0, 500),
    s(100, -4.5, -500),
    s(130, 1.5, 400),
    s(130, -1.5, -400),
    s(90, 0, 600),
    s(120, 3, -600),
    s(120, -3, 200),
    s(80, 0, -200),
    s(170, -5, 0),
    s(90, 2, 300),
    s(130, 0, -300),
    s(120, 0, 0),
  ],
};

export const courseSpecs = [saltpanSprint, redrockClimb, breakwaterDash] as const;
