import { describe, expect, it } from "vitest";
import {
  BOULDER,
  BUGGY,
  CACTUS,
  FLAG,
  KICKER,
  glyph,
  LOG,
  PALETTE,
  ROCK,
  SIGN,
  textWidth,
  TREE,
} from "../../src/render/art.ts";

const sprites = { BOULDER, BUGGY, CACTUS, FLAG, KICKER, LOG, ROCK, SIGN, TREE };

describe("pixel art", () => {
  for (const [name, rows] of Object.entries(sprites))
    it(`${name} is a rectangle using only known colours`, () => {
      const width = rows[0]!.length;
      for (const row of rows) {
        expect(row).toHaveLength(width);
        for (const c of row) expect(c === "." || c === "C" || c in PALETTE).toBe(true);
      }
    });

  it("has a 3x5 glyph for every letter and digit", () => {
    for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 !:-./<>,") {
      const g = glyph(c);
      expect(g).toHaveLength(5);
      for (const row of g) expect(row).toHaveLength(3);
    }
    expect(glyph("~")).toEqual(glyph(" "));
    expect(glyph("a")).toEqual(glyph("A"));
  });

  it("measures text", () => {
    expect(textWidth("")).toBe(0);
    expect(textWidth("AB")).toBe(7);
    expect(textWidth("AB", 2)).toBe(14);
  });
});
