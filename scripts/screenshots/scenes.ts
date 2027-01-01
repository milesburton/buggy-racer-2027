// WHAT to photograph. Only this file knows the game; capture.ts only knows how to drive a page.

/** The game's state, as it publishes it in `data-` attributes on the canvas. */
export type State = Readonly<Record<string, string | undefined>>;

export type Step =
  | { readonly press: string }
  | { readonly hold: string }
  | { readonly release: string }
  /** Let game time pass, in milliseconds. */
  | { readonly wait: number }
  /** Let game time pass until the state matches. Never matching fails the run. */
  | { readonly until: (s: State) => boolean; readonly within?: number };

export const SCREENS = {
  desktop: { viewport: { width: 1280, height: 720 } },
  landscape: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  portrait: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  small: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true },
} as const;

export type Scene = {
  /** The file name, without `.png`. */
  readonly name: string;
  readonly query?: string;
  /** Photograph the whole cabinet on this screen; otherwise the picture alone. */
  readonly cabinet?: keyof typeof SCREENS;
  readonly steps: readonly Step[];
};

const start: Step = { press: "Enter" };

/** Segments past the start of fork `n` (negative before it). */
const forkAt = (n: number, from: number, to: number) => (s: State) => {
  const [fork, , into] = (s["fork"] ?? "").split(" ");
  return Number(fork) === n && Number(into) >= from && Number(into) < to;
};

const near = (kind: string) => (s: State) => (s["near"] ?? "").split(" ").includes(kind);

const looped = (from: number) => (s: State) => s["loop"] !== "" && Number(s["loop"]) >= from;

/** An autopilot race on a course, taking the given sides. */
const ride = (name: string, course: string, sides: string, ...steps: readonly Step[]): Scene => ({
  name,
  query: `course=${course}&autopilot=${sides}`,
  steps: [start, ...steps],
});

const courses = ["saltpan", "redrock", "breakwater"];

const courseScenes: readonly Scene[] = courses.map((c) =>
  ride(`course-${c}`, c, "lr", { wait: 4200 })
);

/** Each fork from just before (the signs) and just after (the roads parting). */
const forkScenes: readonly Scene[] = courses.flatMap((c) =>
  [0, 1].flatMap((n) => [
    ride(`fork-${c}-${n + 1}`, c, "rl", { until: forkAt(n, -34, -20) }),
    ride(`split-${c}-${n + 1}`, c, "rl", { until: forkAt(n, 16, 26) }),
  ])
);

/** Where each course's loop is: the sides that lead to it. */
const loopScenes: readonly Scene[] = [
  ["saltpan", "l"],
  ["redrock", "ll"],
  ["breakwater", "ll"],
].flatMap(([course, sides]) => [
  ride(`loop-${course}-approach`, course!, sides!, { until: (s) => Number(s["loopIn"]) <= 45 }),
  ride(`loop-${course}-entry`, course!, sides!, { until: looped(0.1) }),
  ride(`loop-${course}-top`, course!, sides!, { until: looped(0.48) }),
  ride(`loop-${course}-exit`, course!, sides!, { until: looped(0.86) }),
]);

const obstacleScenes: readonly Scene[] = [
  ride("obstacle-flag", "saltpan", "r", { until: near("flag") }),
  ride("obstacle-log", "saltpan", "l", { until: near("log") }),
  ride("obstacle-rock", "redrock", "l", { until: near("rock") }),
  ride("obstacle-boulder", "redrock", "rr", { until: near("boulder") }),
  ride("obstacle-kicker", "redrock", "l", { until: near("kicker") }),
  ride("obstacle-gate", "saltpan", "rr", { until: near("gate") }),
  ride("obstacle-water", "saltpan", "ll", { until: forkAt(1, 70, 400) }, { until: near("water") }),
  ride("obstacle-tunnel-mouth", "redrock", "l", { until: near("tunnel") }),
  ride("obstacle-tunnel", "redrock", "l", { until: (s) => s["zone"] === "tunnel" }, { wait: 700 }),
  ride("obstacle-bridge", "redrock", "r", { until: (s) => s["zone"] === "bridge" }, { wait: 500 }),
];

/** The controls around the screen: resting, pressed (the keys light them), and paused. */
const cabinetScenes = (cabinet: keyof typeof SCREENS): readonly Scene[] => {
  const driving: readonly Step[] = [start, { hold: "ArrowUp" }, { wait: 1800 }];
  return [
    { name: `${cabinet}-title`, cabinet, steps: [{ wait: 2500 }] },
    {
      name: `${cabinet}-race`,
      cabinet,
      steps: [...driving, { hold: "ArrowLeft" }, { wait: 120 }],
    },
    {
      name: `${cabinet}-paused`,
      cabinet,
      steps: [...driving, { press: "p" }, { release: "ArrowUp" }, { wait: 100 }],
    },
  ];
};

export const SCENES: readonly Scene[] = [
  { name: "title", steps: [{ wait: 2500 }] },
  ...courseScenes,
  ...forkScenes,
  ...loopScenes,
  {
    name: "loop-fail",
    query: "course=saltpan&autopilot=l&pace=0.4",
    steps: [start, { until: (s) => (s["events"] ?? "").includes("loop-fail") }, { wait: 150 }],
  },
  ...obstacleScenes,
  ride("paused", "breakwater", "lr", { wait: 5000 }, { press: "p" }, { wait: 100 }),
  ride(
    "finish",
    "saltpan",
    "lr",
    {
      until: (s) => s["mode"] === "over",
      within: 90_000,
    },
    { wait: 800 }
  ),
  {
    name: "time-up",
    steps: [
      start,
      { hold: "ArrowUp" },
      { wait: 2500 },
      { release: "ArrowUp" },
      { until: (s) => s["mode"] === "over", within: 90_000 },
      { wait: 800 },
    ],
  },
  {
    name: "crash",
    steps: [
      start,
      { hold: "ArrowUp" },
      { until: (s) => (s["events"] ?? "").includes("crash") },
      {
        wait: 250,
      },
    ],
  },
  ...(["desktop", "landscape", "portrait", "small"] as const).flatMap(cabinetScenes),
];
