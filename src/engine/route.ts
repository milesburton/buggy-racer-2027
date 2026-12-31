import type { Course, Segment, Stretch } from "./course.ts";

// The road as one line: the course with a branch chosen at every fork.

export type Side = "left" | "right";

export type Fork = {
  /** Route index of the first segment of the branch, and one past its last. */
  readonly start: number;
  readonly end: number;
  readonly side: Side;
  readonly labels: readonly [string, string];
  /** The branch not taken, for drawing. */
  readonly other: readonly Segment[];
};

export type Route = {
  readonly segments: readonly Segment[];
  readonly length: number;
  readonly forks: readonly Fork[];
};

export const sideOf = (x: number): Side => (x < 0 ? "left" : "right");

type Building = {
  readonly segments: readonly (readonly Segment[])[];
  readonly forks: readonly Fork[];
  readonly length: number;
  readonly height: number;
};

const append = (b: Building, s: Stretch): Building => ({
  ...b,
  segments: [
    ...b.segments,
    s.segments.map((seg) => ({ ...seg, index: b.length + seg.index, y: b.height + seg.y })),
  ],
  length: b.length + s.segments.length,
  height: b.height + s.rise,
});

/** `sides` gives the branch at each fork in turn; missing ones are left. */
export const buildRoute = (course: Course, sides: readonly Side[] = []): Route => {
  const built = course.parts.reduce<Building>(
    (b, part) => {
      if ("road" in part) return append(b, part.road);
      const side = sides[b.forks.length] ?? "left";
      const [left, right] = part.fork;
      const taken = side === "left" ? left : right;
      const fork: Fork = {
        start: b.length,
        end: b.length + taken.segments.length,
        side,
        labels: [left.label, right.label],
        other: (side === "left" ? right : left).segments,
      };
      return { ...append(b, taken), forks: [...b.forks, fork] };
    },
    { segments: [], forks: [], length: 0, height: 0 }
  );
  return { segments: built.segments.flat(), length: built.length, forks: built.forks };
};
