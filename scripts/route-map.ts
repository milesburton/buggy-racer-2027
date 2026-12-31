import type { Course, Segment, Stretch } from "../src/engine/course.ts";

// Draws a course as a line from start to finish, split where the road forks. Lengths are to scale.

const SCALE = 0.28;
const MID = 90;
const APART = 46;

const attr = (values: Record<string, string | number>): string =>
  Object.entries(values)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");

const tag = (name: string, values: Record<string, string | number>, body = "") =>
  `<${name} ${attr(values)}>${body}</${name}>`;

const label = (x: number, y: number, s: string, fill = "#f8f8f8") =>
  tag("text", { x, y, fill, "text-anchor": "middle", "font-size": 11 }, s);

const COLOURS = { tunnel: "#a46430", bridge: "#3878d0" } as const;

/** The runs of tunnel or bridge along a stretch. */
const zones = (segments: readonly Segment[]) =>
  segments.flatMap((s, i) => {
    if (!s.zone || segments[i - 1]?.zone === s.zone) return [];
    const end = segments.findIndex((t, j) => j > i && t.zone !== s.zone);
    return [{ zone: s.zone, from: i, to: end < 0 ? segments.length : end }];
  });

const road = (stretch: Stretch, x: number, width: number, y: number): string => {
  const per = width / stretch.segments.length;
  const line = (from: number, to: number, colour: string, thick: number) =>
    tag("line", {
      x1: x + from * per,
      x2: x + to * per,
      y1: y,
      y2: y,
      stroke: colour,
      "stroke-width": thick,
    });
  return [
    line(0, stretch.segments.length, "#b4b4be", 8),
    ...zones(stretch.segments).map((z) => line(z.from, z.to, COLOURS[z.zone], 12)),
    ...stretch.segments.flatMap((s, i) =>
      s.loop
        ? [
            tag("circle", {
              cx: x + i * per,
              cy: y - 11,
              r: 9,
              fill: "none",
              stroke: "#70e0f8",
              "stroke-width": 3,
            }),
          ]
        : []
    ),
    ...stretch.segments.flatMap((s, i) =>
      s.checkpoint
        ? [tag("rect", { x: x + i * per - 2, y: y - 12, width: 4, height: 24, fill: "#f8d028" })]
        : []
    ),
  ].join("");
};

type Drawn = { readonly x: number; readonly body: readonly string[] };

export const routeMap = (course: Course): string => {
  const drawn = course.parts.reduce<Drawn>(
    ({ x, body }, part) => {
      if ("road" in part) {
        const width = part.road.segments.length * SCALE;
        return { x: x + width, body: [...body, road(part.road, x, width, MID)] };
      }
      // Both branches span the same width on the page; their true lengths are written beside them.
      const width = Math.max(...part.fork.map((s) => s.segments.length)) * SCALE;
      const branches = part.fork.map((s, n) => {
        const y = MID + (n === 0 ? -APART : APART);
        const bend = (from: number, to: number) =>
          tag("path", {
            d: `M${from},${MID} L${to},${y}`,
            stroke: "#b4b4be",
            "stroke-width": 8,
            fill: "none",
          });
        const metres = Math.round((s.segments.length * 200) / 220 / 10) * 10;
        return (
          bend(x, x + 20) +
          bend(x + width, x + width - 20) +
          road(s, x + 20, width - 40, y) +
          label(x + width / 2, y + (n === 0 ? -24 : 26), `${s.label} (${metres} m)`, "#48b83c")
        );
      });
      return { x: x + width, body: [...body, ...branches] };
    },
    { x: 30, body: [] }
  );
  const width = Math.round(drawn.x + 40);
  return tag(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: `0 0 ${width} 180`,
      width,
      height: 180,
      "font-family": "monospace",
    },
    tag("rect", { width, height: 180, fill: "#101018" }) +
      drawn.body.join("") +
      label(30, MID + 24, "START") +
      label(drawn.x, MID + 24, "FINISH")
  );
};
