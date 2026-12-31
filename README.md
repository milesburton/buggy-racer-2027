# Buggy Racer 2027

> **Work in progress. This is a toy project**, built for fun and to experiment. Expect missing features, rough edges and breaking changes. Not production software.

A mid-80s style pixel-art off-road racer for the browser. Race the clock over three courses: grab
flags, jump logs, dodge boulders and reach each checkpoint for more time.

Play it: <https://milesburton.com/buggy-racer-2027/>

## Courses

| Course | Character |
| --- | --- |
| Saltpan Sprint | Salt flat and red mesas; a forgiving clock |
| Redrock Climb | Steep, twisting canyon; a tighter clock |
| Breakwater Dash | Long coast road with sweeping bends; the tightest clock |

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Choose a course | Left and right, or 1 to 3 | Tap the side edges of the title screen |
| Start | Enter or Space | Tap the middle |
| Drive and brake | Up and down, or W and S | Hold to drive; two fingers brake |
| Steer | Left and right, or A and D | Hold the left or right third |
| Pause | P or Escape | Tap the button at the top left |
| Sound | M | |

Flags score points; collect the five colours in order (the HUD shows the next one) for a bonus. Logs
launch you into the air, clearing rocks beyond them. A rock tips you onto two wheels; a second one
while tipped is a crash. Boulders and roadside scenery always crash you. Your best score on each
course is kept in the browser.

Add `?autopilot` to the address to watch the computer drive a whole race (its scores are not kept).

## Developing

```sh
npm ci
npm run dev        # develop
npm run check      # format, lint, types, docs lint and tests with coverage
npx playwright install chromium   # once
npm run e2e        # build and play it in a browser
npm run build      # dist/index.html (single file, works from file://)
```

The documentation site is in `docs/site/` (`npm ci && npm run dev` there). It covers the design,
[how the code is laid out](docs/site/src/content/docs/reference/architecture.md) and
[what is left for later](docs/site/src/content/docs/reference/roadmap.md).

This is an original game in a classic genre. The courses, buggy, scenery, font, sounds and screens
are all our own; nothing is copied from any existing game.
