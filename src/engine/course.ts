import { createRng, pick, type Rng } from "./rng.ts";

// A course is a list of road segments, each with a bend, a height and the things on or beside it.
// Obstacles come from a seeded generator that always leaves one of three lanes clear.

type ThingKind = "flag" | "rock" | "log" | "boulder" | "tree" | "cactus" | "sign";
export type FlagColour = 0 | 1 | 2 | 3 | 4;

export type Thing = {
  readonly kind: ThingKind;
  /** Sideways position in road half-widths. */
  readonly x: number;
  /** Half its width, in half-widths, for collisions. */
  readonly halfWidth: number;
  readonly colour?: FlagColour;
};

export type Segment = {
  readonly index: number;
  readonly curve: number;
  /** Height of the road at the start of this segment (world units). */
  readonly y: number;
  readonly things: readonly Thing[];
  readonly checkpoint: boolean;
  readonly finish: boolean;
};

export type Section = { readonly length: number; readonly curve: number; readonly hill: number };

/** Which scenery and colours a course wears. */
export type Theme = "saltpan" | "canyon" | "coast";

export type CourseSpec = {
  readonly id: string;
  readonly name: string;
  readonly theme: Theme;
  readonly seed: number;
  readonly sections: readonly Section[];
  /** Segment indexes of time checkpoints (the finish is the last segment). */
  readonly checkpoints: readonly number[];
  /** Plain stretch at the start and before each checkpoint with no obstacles. */
  readonly calm: number;
  /** Time on the clock at the start, and added at each checkpoint. */
  readonly startSeconds: number;
  readonly bonusSeconds: number;
  /** What grows beside the road; repeats make a kind commoner. */
  readonly scenery: readonly ThingKind[];
};

export type Course = {
  readonly id: string;
  readonly name: string;
  readonly theme: Theme;
  readonly segments: readonly Segment[];
  readonly length: number;
  readonly startSeconds: number;
  readonly bonusSeconds: number;
};

export const LANES = [-0.6, 0, 0.6] as const;

const halfWidthOf: Record<ThingKind, number> = {
  flag: 0.1,
  rock: 0.14,
  log: 0.42,
  boulder: 0.26,
  tree: 0.22,
  cactus: 0.14,
  sign: 0.18,
};

const thing = (kind: ThingKind, x: number, colour?: FlagColour): Thing => ({
  kind,
  x,
  halfWidth: halfWidthOf[kind],
  ...(colour === undefined ? {} : { colour }),
});

const ease = (a: number, b: number, t: number): number =>
  a + (b - a) * ((1 - Math.cos(t * Math.PI)) / 2);

/** One obstacle pattern across the lanes. At least one lane is always left clear. */
const pattern = (rng: Rng, colour: FlagColour): readonly Thing[] => {
  const roll = rng();
  const lane = pick(rng, LANES);
  const other = pick(
    rng,
    LANES.filter((l) => l !== lane)
  );
  if (roll < 0.34) return [thing("flag", lane, colour)];
  if (roll < 0.5) return [thing("rock", lane)];
  if (roll < 0.64) return [thing("log", 0)];
  if (roll < 0.8) return [thing("boulder", lane)];
  if (roll < 0.9) return [thing("boulder", lane), thing("boulder", other)];
  return [thing("rock", lane), thing("flag", other, colour)];
};

const scenery = (rng: Rng, kinds: readonly ThingKind[]): Thing => {
  const side = rng() < 0.5 ? -1 : 1;
  const kind = pick(rng, kinds);
  return thing(kind, side * (1.35 + rng() * 0.9));
};

type Shape = { readonly curve: number; readonly y: number };

const shapeOf = (sections: readonly Section[]): readonly Shape[] =>
  sections.flatMap((s, n) => {
    const start = sections.slice(0, n).reduce((h, before) => h + before.hill, 0);
    return Array.from({ length: s.length }, (_, i) => ({
      curve: s.curve,
      y: ease(start, start + s.hill, i / s.length),
    }));
  });

type Placing = {
  readonly gap: number;
  readonly flags: number;
  readonly things: readonly (readonly Thing[])[];
};

/** The things on every segment. The seeded generator is drawn from in segment order. */
const place = (spec: CourseSpec, count: number): readonly (readonly Thing[])[] => {
  const rng = createRng(spec.seed);
  const last = count - 1;
  const quiet = (i: number) =>
    i < spec.calm ||
    i > last - 10 ||
    spec.checkpoints.some((c) => i > c - spec.calm / 2 && i < c + 6);
  const placed = Array.from({ length: count }, (_, i) => i).reduce<Placing>(
    (acc, index) => {
      const beside = index % 7 === 3 || rng() < 0.08 ? [scenery(rng, spec.scenery)] : [];
      const gap = acc.gap - 1;
      const open = !quiet(index) && gap <= 0;
      const onRoad = open ? pattern(rng, (acc.flags % 5) as FlagColour) : [];
      return {
        gap: open ? 18 + Math.floor(rng() * 15) : gap,
        flags: acc.flags + onRoad.filter((t) => t.kind === "flag").length,
        // Appended in place: copying thousands of rows each step would be quadratic.
        things: Object.assign(acc.things, { [index]: [...beside, ...onRoad] }),
      };
    },
    { gap: 0, flags: 0, things: [] }
  );
  return placed.things;
};

export const buildCourse = (spec: CourseSpec): Course => {
  const shape = shapeOf(spec.sections);
  const things = place(spec, shape.length);
  const segments = shape.map(({ curve, y }, index): Segment => ({
    index,
    curve,
    y,
    things: things[index] ?? [],
    checkpoint: spec.checkpoints.includes(index),
    finish: index === shape.length - 1,
  }));
  return {
    id: spec.id,
    name: spec.name,
    theme: spec.theme,
    segments,
    length: segments.length,
    startSeconds: spec.startSeconds,
    bonusSeconds: spec.bonusSeconds,
  };
};
