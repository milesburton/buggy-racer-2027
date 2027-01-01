import { createRng, pick, type Rng } from "./rng.ts";
import { BRIDGE_WIDTH } from "./rules.ts";

// A course is a chain of parts: plain road, or a fork with two branches that rejoin. Each part is
// a list of road segments with obstacles from a seeded generator that always leaves a way through.

type ThingKind =
  | "flag"
  | "rock"
  | "log"
  | "boulder"
  | "tree"
  | "cactus"
  | "sign"
  | "water"
  | "kicker"
  | "gate";
export type FlagColour = 0 | 1 | 2 | 3 | 4;

export type Thing = {
  readonly kind: ThingKind;
  /** Sideways position in road half-widths. */
  readonly x: number;
  /** Half its width, in half-widths, for collisions. For a gate, half the opening. */
  readonly halfWidth: number;
  readonly colour?: FlagColour;
};

export type Feature = "tunnel" | "bridge" | "loop";

export type Segment = {
  readonly index: number;
  readonly curve: number;
  /** Height of the road at the start of this segment (world units). */
  readonly y: number;
  /** Half-width of the road, 1 being normal. */
  readonly width: number;
  readonly things: readonly Thing[];
  readonly zone?: "tunnel" | "bridge";
  /** A loop-the-loop starts here. */
  readonly loop: boolean;
  readonly checkpoint: boolean;
  readonly finish: boolean;
};

export type Section = {
  readonly length: number;
  readonly curve: number;
  readonly hill: number;
  readonly feature?: Feature;
};

/** The obstacle patterns a stretch draws from; repeats make one commoner. */
export type Pattern =
  | "flag"
  | "rock"
  | "log"
  | "boulder"
  | "pair"
  | "rockFlag"
  | "water"
  | "kicker"
  | "gate";

export type BranchSpec = {
  /** The word on the signs before the fork. */
  readonly label: string;
  readonly sections: readonly Section[];
  readonly mix: readonly Pattern[];
};

type PartSpec =
  | { readonly road: BranchSpec; readonly checkpoint?: boolean }
  | { readonly fork: readonly [BranchSpec, BranchSpec] };

/** Which scenery and colours a course wears. */
export type Theme = "saltpan" | "canyon" | "coast";

export type CourseSpec = {
  readonly id: string;
  readonly name: string;
  readonly theme: Theme;
  readonly seed: number;
  readonly parts: readonly PartSpec[];
  /** Time on the clock at the start, and added at each checkpoint. */
  readonly startSeconds: number;
  readonly bonusSeconds: number;
  /** What grows beside the road; repeats make a kind commoner. */
  readonly scenery: readonly ThingKind[];
};

/** A built stretch of road. Indexes and heights count from its own start. */
export type Stretch = {
  readonly label: string;
  readonly segments: readonly Segment[];
  readonly rise: number;
};

type Part = { readonly road: Stretch } | { readonly fork: readonly [Stretch, Stretch] };

export type Course = {
  readonly id: string;
  readonly name: string;
  readonly theme: Theme;
  readonly parts: readonly Part[];
  readonly startSeconds: number;
  readonly bonusSeconds: number;
};

export const LANES = [-0.6, 0, 0.6] as const;

/** Plain road at the start of each branch, so the two can be told apart and steered into. */
export const SPLIT_SEGMENTS = 60;
/** No obstacles this far before a fork. */
const APPROACH = 80;
/** And this far before any join, so a jump cannot carry into the next stretch. */
const TAIL = 30;
/** Where in its section a loop stands: room to get up to speed, then room to land. */
const LOOP_AT = 90;
/** A jump off a log cannot be steered, so nothing lies within its flight. */
export const JUMP_CLEARANCE = 50;
const GAP = 18;
/** Time to steer right across the road. */
const PAIR_CLEARANCE = 30;

const halfWidthOf: Record<ThingKind, number> = {
  flag: 0.1,
  rock: 0.14,
  log: 0.42,
  boulder: 0.26,
  tree: 0.22,
  cactus: 0.14,
  sign: 0.18,
  water: 0.3,
  kicker: 0.16,
  gate: 0.3,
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
const lay = (rng: Rng, pattern: Pattern, colour: FlagColour): readonly Thing[] => {
  const lane = pick(rng, LANES);
  const other = pick(
    rng,
    LANES.filter((l) => l !== lane)
  );
  switch (pattern) {
    case "flag":
      return [thing("flag", lane, colour)];
    case "log":
      return [thing("log", 0)];
    case "pair":
      return [thing("boulder", lane), thing("boulder", other)];
    case "rockFlag":
      return [thing("rock", lane), thing("flag", other, colour)];
    default:
      return [thing(pattern, lane)];
  }
};

const scenery = (rng: Rng, kinds: readonly ThingKind[]): Thing => {
  const side = rng() < 0.5 ? -1 : 1;
  const kind = pick(rng, kinds);
  return thing(kind, side * (1.35 + rng() * 0.9));
};

type Shape = {
  readonly curve: number;
  readonly y: number;
  readonly feature: Feature | undefined;
  /** How far into its section, and how long that is. */
  readonly at: number;
  readonly of: number;
};

const shapeOf = (sections: readonly Section[]): readonly Shape[] =>
  sections.flatMap((s, n) => {
    const start = sections.slice(0, n).reduce((h, before) => h + before.hill, 0);
    return Array.from({ length: s.length }, (_, at) => ({
      curve: s.curve,
      y: ease(start, start + s.hill, at / s.length),
      feature: s.feature,
      at,
      of: s.length,
    }));
  });

/** A bridge deck narrows from the road's width at each end. */
const widthOf = (s: Shape): number => {
  if (s.feature !== "bridge") return 1;
  const fromEnd = Math.min(s.at, s.of - 1 - s.at);
  return Math.max(BRIDGE_WIDTH, 1 - fromEnd * 0.03);
};

type StretchOptions = {
  readonly seed: number;
  readonly scenery: readonly ThingKind[];
  /** Plain road at the start and end. */
  readonly head: number;
  readonly tail: number;
  /** No roadside scenery within this of either end, where a second road runs alongside. */
  readonly clearVerge?: number;
  readonly checkpoint: boolean;
  readonly finish: boolean;
};

const gapAfter = (laid: readonly Thing[]): number => {
  if (laid.some((t) => t.kind === "log")) return JUMP_CLEARANCE;
  // Two boulders leave one lane, which the next pattern may have to be crossed from.
  return laid.filter((t) => t.kind === "boulder").length > 1 ? PAIR_CLEARANCE : GAP;
};

type Placing = {
  readonly gap: number;
  readonly flags: number;
  readonly things: readonly (readonly Thing[])[];
};

const span = (from: number, to: number): number[] =>
  Array.from({ length: to - from }, (_, i) => from + i);

/** Segments where nothing may be put on the road. */
const quietAt = (shape: readonly Shape[], o: StretchOptions): ReadonlySet<number> =>
  new Set([
    ...span(0, o.head),
    ...span(shape.length - o.tail, shape.length),
    ...shape.flatMap((s, i) => {
      // Room to get back up to speed before a loop, and to line up before a bridge.
      if (s.feature === "loop" && s.at === 0) return span(i - 20, i + s.of);
      if (s.feature === "bridge") return span(i - (s.at === 0 ? 40 : 0), i + 1);
      return [];
    }),
  ]);

/** The things on every segment. The seeded generator is drawn from in segment order. */
const place = (
  shape: readonly Shape[],
  mix: readonly Pattern[],
  o: StretchOptions
): readonly (readonly Thing[])[] => {
  const rng = createRng(o.seed);
  const quiet = quietAt(shape, o);
  const placed = shape.reduce<Placing>(
    (acc, s, index) => {
      const verge = o.clearVerge ?? 0;
      const alongside = index < verge || index >= shape.length - verge;
      const open = s.feature === undefined && !alongside && (index % 7 === 3 || rng() < 0.08);
      const beside = open ? [scenery(rng, o.scenery)] : [];
      const gap = acc.gap - 1;
      const due = gap <= 0 && !quiet.has(index);
      const onRoad = due ? lay(rng, pick(rng, mix), (acc.flags % 5) as FlagColour) : [];
      return {
        gap: due ? gapAfter(onRoad) + Math.floor(rng() * 15) : gap,
        flags: acc.flags + onRoad.filter((t) => t.kind === "flag").length,
        // Appended in place: copying thousands of rows each step would be quadratic.
        things: Object.assign(acc.things, { [index]: [...beside, ...onRoad] }),
      };
    },
    { gap: 0, flags: 0, things: [] }
  );
  return placed.things;
};

const buildStretch = (spec: BranchSpec, o: StretchOptions): Stretch => {
  const shape = shapeOf(spec.sections);
  const things = place(shape, spec.mix, o);
  const segments = shape.map((s, index): Segment => ({
    index,
    curve: s.curve,
    y: s.y,
    width: widthOf(s),
    things: things[index] ?? [],
    ...(s.feature === "tunnel" || s.feature === "bridge" ? { zone: s.feature } : {}),
    loop: s.feature === "loop" && s.at === LOOP_AT,
    checkpoint: o.checkpoint && index === shape.length - 1,
    finish: o.finish && index === shape.length - 1,
  }));
  return {
    label: spec.label,
    segments,
    rise: spec.sections.reduce((h, s) => h + s.hill, 0),
  };
};

const split: Section = { length: SPLIT_SEGMENTS, curve: 0, hill: 0 };

export const buildCourse = (spec: CourseSpec): Course => {
  const parts = spec.parts.map((p, n): Part => {
    const base = {
      seed: spec.seed + n * 101,
      scenery: spec.scenery,
      finish: n === spec.parts.length - 1,
    };
    const next = spec.parts[n + 1];
    if ("road" in p) {
      const head = n === 0 ? 40 : 20;
      const tail = next && "fork" in next ? APPROACH : TAIL;
      const options = { ...base, head, tail, checkpoint: p.checkpoint ?? false };
      return { road: buildStretch(p.road, options) };
    }
    const branch = (b: BranchSpec, side: number) =>
      buildStretch(
        { ...b, sections: [split, ...b.sections] },
        {
          ...base,
          seed: base.seed + side,
          head: SPLIT_SEGMENTS,
          tail: TAIL,
          clearVerge: 70,
          checkpoint: false,
        }
      );
    return { fork: [branch(p.fork[0], 1), branch(p.fork[1], 2)] };
  });
  return {
    id: spec.id,
    name: spec.name,
    theme: spec.theme,
    parts,
    startSeconds: spec.startSeconds,
    bonusSeconds: spec.bonusSeconds,
  };
};
