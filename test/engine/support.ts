import type { Course, Segment, Stretch, Thing } from "../../src/engine/course.ts";
import { CHECKPOINT_BONUS_SECONDS, START_SECONDS } from "../../src/engine/rules.ts";

type Extra = (index: number) => Partial<Segment>;

/** A flat, straight stretch with chosen things at chosen segments. */
export const stretch = (
  length = 400,
  things: Record<number, Thing[]> = {},
  extra: Extra = () => ({}),
  curve = 0,
  label = ""
): Stretch => ({
  label,
  rise: 0,
  segments: Array.from({ length }, (_, index) => ({
    index,
    curve,
    y: 0,
    width: 1,
    things: things[index] ?? [],
    loop: false,
    checkpoint: false,
    finish: false,
    ...extra(index),
  })),
});

export const course = (parts: Course["parts"]): Course => ({
  id: "test",
  name: "test",
  theme: "saltpan",
  startSeconds: START_SECONDS,
  bonusSeconds: CHECKPOINT_BONUS_SECONDS,
  parts,
});

/** One plain road with a checkpoint at 200 and the finish at its end. */
export const testCourse = (
  things: Record<number, Thing[]> = {},
  length = 400,
  curve = 0,
  extra: Extra = () => ({})
): Course =>
  course([
    {
      road: stretch(
        length,
        things,
        (i) => ({ checkpoint: i === 200, finish: i === length - 1, ...extra(i) }),
        curve
      ),
    },
  ]);
