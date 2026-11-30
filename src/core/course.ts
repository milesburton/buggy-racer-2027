import { createRng, pick, type Rng } from './rng.ts';

// A course is a long list of road segments. Each has a bend (curve), a height, and the things
// standing on or beside it. Sections describe the shape; obstacles are placed by a seeded generator
// that always leaves at least one of three lanes clear.

export type ThingKind = 'flag' | 'rock' | 'log' | 'boulder' | 'tree' | 'cactus' | 'sign';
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

export type CourseSpec = {
  readonly name: string;
  readonly seed: number;
  readonly sections: readonly Section[];
  /** Segment indexes of time checkpoints (the finish is the last segment). */
  readonly checkpoints: readonly number[];
  /** Plain stretch at the start and before each checkpoint with no obstacles. */
  readonly calm: number;
};

export type Course = {
  readonly name: string;
  readonly segments: readonly Segment[];
  readonly length: number;
};

export const LANES = [-0.6, 0, 0.6] as const;

export const halfWidthOf: Record<ThingKind, number> = {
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
const pattern = (rng: Rng, flagColour: () => FlagColour): Thing[] => {
  const roll = rng();
  const lane = pick(rng, LANES);
  const other = pick(
    rng,
    LANES.filter((l) => l !== lane),
  );
  if (roll < 0.34) return [thing('flag', lane, flagColour())];
  if (roll < 0.5) return [thing('rock', lane)];
  if (roll < 0.64) return [thing('log', 0)];
  if (roll < 0.8) return [thing('boulder', lane)];
  if (roll < 0.9) return [thing('boulder', lane), thing('boulder', other)];
  return [thing('rock', lane), thing('flag', other, flagColour())];
};

const scenery = (rng: Rng): Thing[] => {
  const side = rng() < 0.5 ? -1 : 1;
  const kind: ThingKind = pick(rng, ['tree', 'cactus', 'cactus', 'tree', 'sign']);
  return [thing(kind, side * (1.35 + rng() * 0.9))];
};

export const buildCourse = (spec: CourseSpec): Course => {
  const rng = createRng(spec.seed);
  let colour = 0;
  const flagColour = (): FlagColour => {
    const c = (colour % 5) as FlagColour;
    colour++;
    return c;
  };
  const shape: { curve: number; y: number }[] = [];
  let height = 0;
  for (const s of spec.sections) {
    const start = height;
    for (let i = 0; i < s.length; i++)
      shape.push({ curve: s.curve, y: ease(start, start + s.hill, i / s.length) });
    height = start + s.hill;
  }
  const last = shape.length - 1;
  const quiet = (i: number) =>
    i < spec.calm ||
    i > last - 10 ||
    spec.checkpoints.some((c) => i > c - spec.calm / 2 && i < c + 6);
  let gap = 0;
  const segments = shape.map(({ curve, y }, index): Segment => {
    const things: Thing[] = [];
    if (index % 7 === 3 || rng() < 0.08) things.push(...scenery(rng));
    gap--;
    if (!quiet(index) && gap <= 0) {
      things.push(...pattern(rng, flagColour));
      gap = 18 + Math.floor(rng() * 15);
    }
    return {
      index,
      curve,
      y,
      things,
      checkpoint: spec.checkpoints.includes(index),
      finish: index === last,
    };
  });
  return { name: spec.name, segments, length: segments.length };
};

/** The first course: out across a salt flat, up through red canyons, and down to the coast. */
export const saltpanSprint: CourseSpec = {
  name: 'Saltpan Sprint',
  seed: 2027,
  calm: 40,
  checkpoints: [700, 1450],
  sections: [
    { length: 120, curve: 0, hill: 0 },
    { length: 90, curve: 2, hill: 600 },
    { length: 80, curve: 0, hill: -600 },
    { length: 110, curve: -3, hill: 0 },
    { length: 70, curve: 0, hill: 1200 },
    { length: 60, curve: 1.5, hill: -400 },
    { length: 100, curve: 0, hill: -800 },
    { length: 90, curve: -2, hill: 300 },
    { length: 120, curve: 3.5, hill: 0 },
    { length: 80, curve: 0, hill: -300 },
    { length: 100, curve: -2.5, hill: 900 },
    { length: 60, curve: 0, hill: -900 },
    { length: 110, curve: 2, hill: 0 },
    { length: 90, curve: -1.5, hill: 500 },
    { length: 120, curve: 0, hill: -500 },
    { length: 100, curve: 3, hill: 0 },
    { length: 80, curve: -3, hill: 700 },
    { length: 120, curve: 0, hill: -700 },
  ],
};
