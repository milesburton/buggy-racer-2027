import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildCourse } from "../src/engine/course.ts";
import { courseSpecs } from "../src/engine/courses.ts";
import { routeMap } from "./route-map.ts";

const OUT = resolve(import.meta.dirname, "../docs/site/public/maps");

await mkdir(OUT, { recursive: true });
for (const spec of courseSpecs)
  await writeFile(`${OUT}/${spec.id}.svg`, routeMap(buildCourse(spec)));
