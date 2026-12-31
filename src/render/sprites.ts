import type { Thing } from "../engine/course.ts";
import {
  BOULDER,
  BUGGY,
  CACTUS,
  FLAG,
  FLAG_COLOURS,
  KICKER,
  LOG,
  PALETTE,
  ROCK,
  SIGN,
  TREE,
} from "./art.ts";

export type Sprite = HTMLCanvasElement;

const spriteFrom = (
  rows: readonly string[],
  colourFor: (c: string) => string | undefined
): Sprite => {
  const c = document.createElement("canvas");
  c.width = rows[0]!.length;
  c.height = rows.length;
  const g = c.getContext("2d")!;
  for (const [y, row] of rows.entries())
    for (const [x, ch] of [...row].entries()) {
      const colour = colourFor(ch);
      if (!colour) continue;
      g.fillStyle = colour;
      g.fillRect(x, y, 1, 1);
    }
  return c;
};

const plain = (rows: readonly string[]) => spriteFrom(rows, (c) => PALETTE[c]);

/** Water lies flat and gates are built from shapes, so neither has a sprite. */
export type Sprites = Record<Exclude<Thing["kind"], "water" | "gate"> | "buggy", Sprite> & {
  flags: readonly Sprite[];
};

export const loadSprites = (): Sprites => {
  const flags = FLAG_COLOURS.map((colour) =>
    spriteFrom(FLAG, (c) => (c === "C" ? colour : PALETTE[c]))
  );
  return {
    buggy: plain(BUGGY),
    flag: flags[0]!,
    flags,
    rock: plain(ROCK),
    log: plain(LOG),
    boulder: plain(BOULDER),
    tree: plain(TREE),
    cactus: plain(CACTUS),
    sign: plain(SIGN),
    kicker: plain(KICKER),
  };
};
