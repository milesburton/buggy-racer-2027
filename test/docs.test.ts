import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { routeMap } from "../scripts/route-map.ts";
import { SCENES } from "../scripts/screenshots/scenes.ts";
import { buildCourse } from "../src/engine/course.ts";
import { courseSpecs } from "../src/engine/courses.ts";

const root = resolve(import.meta.dirname, "..");
const DOCS = join(root, "docs/site/src/content/docs");

const pages = [
  join(root, "README.md"),
  ...readdirSync(DOCS, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".md"))
    .map((f) => join(DOCS, f)),
];

const referenced = (pattern: RegExp): string[] =>
  pages.flatMap((p) => [...readFileSync(p, "utf8").matchAll(pattern)].map((m) => m[1]!));

describe("pictures", () => {
  it("has a scene for every screenshot the pages show", () => {
    const names = new Set(SCENES.map((s) => s.name));
    const shown = referenced(/docs\/shots\/([\w-]+)\.png/g);
    expect(shown.length).toBeGreaterThan(20);
    expect(shown.filter((n) => !names.has(n))).toEqual([]);
  });

  it("names each scene once", () => {
    expect(new Set(SCENES.map((s) => s.name)).size).toBe(SCENES.length);
  });

  it("has a route map for every one the pages show, naming each branch", () => {
    const ids = courseSpecs.map((c) => c.id as string);
    expect(referenced(/docs\/maps\/([\w-]+)\.svg/g).filter((n) => !ids.includes(n))).toEqual([]);
    for (const spec of courseSpecs) {
      const map = routeMap(buildCourse(spec));
      for (const part of spec.parts)
        if ("fork" in part) for (const b of part.fork) expect(map).toContain(b.label);
    }
  });
});
