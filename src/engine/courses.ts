import type { BranchSpec, CourseSpec, Feature, Pattern, Section } from "./course.ts";
import { CHECKPOINT_BONUS_SECONDS, START_SECONDS } from "./rules.ts";

const s = (length: number, curve: number, hill: number): Section => ({ length, curve, hill });

/** Features stand on straight, level road. */
const feature = (kind: Feature, length: number): Section => ({
  length,
  curve: 0,
  hill: 0,
  feature: kind,
});
const loop = feature("loop", 150);
const tunnel = (length: number) => feature("tunnel", length);
const bridge = (length: number) => feature("bridge", length);

const MIXED: readonly Pattern[] = ["flag", "flag", "rock", "log", "boulder", "pair", "rockFlag"];
const FLAGS: readonly Pattern[] = ["flag", "flag", "flag", "gate", "rockFlag", "log"];
const GATES: readonly Pattern[] = ["gate", "gate", "gate", "flag", "rock", "kicker"];
const SPLASH: readonly Pattern[] = ["water", "water", "flag", "kicker", "log", "rock"];
const ROUGH: readonly Pattern[] = ["rock", "boulder", "pair", "kicker", "log", "flag"];

const branch = (label: string, mix: readonly Pattern[], ...sections: Section[]): BranchSpec => ({
  label,
  mix,
  sections,
});
const road = (mix: readonly Pattern[], ...sections: Section[]) => branch("", mix, ...sections);

/** Out across a salt flat, past a loop or a meadow of flags, and on to the coast. */
export const saltpanSprint: CourseSpec = {
  id: "saltpan",
  name: "Saltpan Sprint",
  theme: "saltpan",
  seed: 2027,
  startSeconds: START_SECONDS,
  bonusSeconds: CHECKPOINT_BONUS_SECONDS,
  scenery: ["tree", "cactus", "cactus", "tree", "sign"],
  parts: [
    { road: road(MIXED, s(120, 0, 0), s(90, 2, 600), s(80, 0, -600), s(110, -2, 0)) },
    {
      fork: [
        branch("LOOP", MIXED, s(60, -1.5, 0), loop, s(70, -2, 0)),
        branch("FLAGS", FLAGS, s(90, 3, 300), s(100, -3, 0), s(90, 2, -300), s(60, 0, 0)),
      ],
    },
    { road: road(MIXED, s(100, 0, 400), s(90, -2, -400), s(60, 0, 0)), checkpoint: true },
    { road: road(MIXED, s(80, 3, 300), s(90, 0, -300), s(60, -2, 0)) },
    {
      fork: [
        branch("SPLASH", SPLASH, s(120, -2.5, 0), s(100, 1.5, 500), s(80, 0, -500)),
        branch("GATES", GATES, s(130, 2, 200), s(140, -2, -200), s(80, 0, 0)),
      ],
    },
    { road: road(MIXED, s(100, 0, 700), s(90, -1.5, -700)), checkpoint: true },
    { road: road(MIXED, s(110, 2, 0), s(100, -3, 500), s(120, 0, -500)) },
  ],
};

/** A canyon: through the rock or over the gorge, then a loop or the long ledge. */
const redrockClimb: CourseSpec = {
  id: "redrock",
  name: "Redrock Climb",
  theme: "canyon",
  seed: 1986,
  startSeconds: 34,
  bonusSeconds: 24,
  scenery: ["cactus", "cactus", "cactus", "sign", "boulder"],
  parts: [
    { road: road(MIXED, s(110, 0, 300), s(80, -3, 900), s(60, 3, 500), s(90, 0, -1100)) },
    {
      fork: [
        branch("TUNNEL", ROUGH, s(40, 0, 0), tunnel(220), s(90, 2, 500), s(80, 0, -500)),
        branch("BRIDGE", FLAGS, s(60, 3, 0), bridge(110), s(80, -3, 0), s(60, 0, 0)),
      ],
    },
    { road: road(MIXED, s(100, 4, 800), s(80, -2, -800), s(60, 0, 0)), checkpoint: true },
    { road: road(ROUGH, s(100, -3.5, 900), s(90, 2.5, -900), s(60, 0, 0)) },
    {
      fork: [
        branch("LOOP", MIXED, s(40, 0, 0), loop, s(80, 3, -600)),
        branch("LEDGE", ROUGH, s(90, -4, 600), s(100, 4, 400), s(110, -3, -700), s(60, 0, -300)),
      ],
    },
    { road: road(MIXED, s(90, 0, 1200), s(80, 4, -1200)), checkpoint: true },
    { road: road(MIXED, s(90, -4, 400), s(90, 3, 900), s(140, 0, -1300)) },
  ],
};

/** A long run by the sea: along the pier or round the bay, then two loops or the headland tunnel. */
const breakwaterDash: CourseSpec = {
  id: "breakwater",
  name: "Breakwater Dash",
  theme: "coast",
  seed: 1995,
  startSeconds: 36,
  bonusSeconds: 31,
  scenery: ["tree", "tree", "tree", "sign"],
  parts: [
    { road: road(MIXED, s(140, 0, 0), s(160, 2.5, 200), s(100, -2.5, -200)) },
    {
      fork: [
        branch("PIER", SPLASH, s(40, 0, 0), bridge(90), s(70, 0, 0), bridge(90), s(50, 0, 0)),
        branch("BAY", GATES, s(120, 4.5, 0), s(150, -3, 300), s(150, 3, -300), s(60, 0, 0)),
      ],
    },
    { road: road(MIXED, s(100, -4.5, 300), s(100, 1.5, -300), s(60, 0, 0)), checkpoint: true },
    { road: road(SPLASH, s(120, -1.5, 400), s(100, 3, -400), s(60, 0, 0)) },
    {
      fork: [
        branch("2 LOOPS", FLAGS, loop, s(40, 0, 0), loop, s(50, 2, 0)),
        branch("TUNNEL", ROUGH, s(80, -3, 0), tunnel(200), s(120, 3, 200), s(80, 0, -200)),
      ],
    },
    { road: road(MIXED, s(100, 0, 600), s(100, -3, -600), s(60, 0, 0)), checkpoint: true },
    { road: road(MIXED, s(120, -5, 0), s(90, 2, 300), s(130, 0, -300)) },
  ],
};

export const courseSpecs = [saltpanSprint, redrockClimb, breakwaterDash] as const;
