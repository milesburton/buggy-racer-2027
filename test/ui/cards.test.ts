import { describe, expect, it } from "vitest";
import { glyph } from "../../src/render/art.ts";
import { CARDS, KEY_ROWS, POINT_ROWS } from "../../src/ui/cards.ts";

describe("the side panel cards", () => {
  it("only use letters the font can draw", () => {
    const blank = glyph(" ").join("");
    const used = [...POINT_ROWS, ...KEY_ROWS].flat().join("") + "POINTSFLAGORDERALL5";
    for (const c of used.replaceAll(" ", "")) expect(glyph(c).join("")).not.toBe(blank);
  });

  it("say their contents to a screen reader", () => {
    expect(CARDS.points.label).toContain("loop 2500");
    expect(CARDS.flags.label).toContain("2000");
    expect(CARDS.points.html).toContain("<svg");
  });
});
