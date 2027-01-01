# Buggy Racer 2027

> **Work in progress. This is a toy project**, built for fun and to experiment. Expect missing features, rough edges and breaking changes. Not production software.

A mid-80s style pixel-art off-road racer for the browser. Race the clock over three courses: grab
flags, pick a route at each fork, ride loop-the-loops and reach each checkpoint for more time.

Play it: <https://milesburton.com/buggy-racer-2027/>.
Read about it: <https://milesburton.com/buggy-racer-2027/docs/>.

<img src="https://milesburton.com/buggy-racer-2027/docs/shots/title.png" alt="Title screen" width="400"> <img src="https://milesburton.com/buggy-racer-2027/docs/shots/loop-saltpan-approach.png" alt="A loop ahead" width="400">
<img src="https://milesburton.com/buggy-racer-2027/docs/shots/loop-saltpan-top.png" alt="Over the top of a loop" width="400"> <img src="https://milesburton.com/buggy-racer-2027/docs/shots/fork-saltpan-1.png" alt="A fork in the road" width="400">
<img src="https://milesburton.com/buggy-racer-2027/docs/shots/split-breakwater-1.png" alt="The roads parting" width="400"> <img src="https://milesburton.com/buggy-racer-2027/docs/shots/obstacle-gate.png" alt="A gate" width="400">
<img src="https://milesburton.com/buggy-racer-2027/docs/shots/obstacle-tunnel.png" alt="In a tunnel" width="400"> <img src="https://milesburton.com/buggy-racer-2027/docs/shots/obstacle-bridge.png" alt="A narrow bridge" width="400">

The pictures are taken from the game by a script on every build.

## Courses

| Course | Character |
| --- | --- |
| Saltpan Sprint | Salt flat and red mesas; loop or flags, then splash or gates |
| Redrock Climb | Steep canyon; tunnel or bridge, then loop or ledge |
| Breakwater Dash | Long coast road; pier or bay, then two loops or a tunnel |

## Controls

| Action | Keyboard | On screen |
| --- | --- | --- |
| Choose a course | Left and right, or 1 to 3 | Steering rocker |
| Start | Enter or Space | START or GO |
| Accelerate and brake | Up and down, or W and S | GO and STOP pedals |
| Steer | Left and right, or A and D | Steering rocker |
| Pause | P or Escape | PAUSE |
| Sound | M | SOUND |

The cabinet controls work by touch or mouse, in portrait and landscape.

<img src="https://milesburton.com/buggy-racer-2027/docs/shots/landscape-race.png" alt="Cabinet controls on a phone held sideways" width="600">

Choose a fork by being on that side of the road when you reach it. Take a loop fast or fall off it.
Jumps, splashes and clean runs through tunnels and over bridges score too.
Drive through gates in a row, use side ramps to go up on two wheels, and keep to the middle on
bridges. Your best score on each course is kept in the browser.

Add `?autopilot=lr` to the address to watch the computer drive (left at the first fork, right at the
second; its scores are not kept), and `&course=redrock` to choose the course.

## Developing

```sh
npm ci
npm run dev        # develop
npm run check      # format, lint, types, docs lint and tests with coverage
npx playwright install chromium   # once
npm run e2e        # build and play it in a browser
npm run build      # dist/index.html (single file, works from file://)
npm run screenshots  # photograph the game for the docs
npm run build:site   # everything that is published
```

The documentation site is in `docs/site/` (`npm ci && npm run dev` there). It covers the design,
[how the code is laid out](docs/site/src/content/docs/reference/architecture.md) and
[what is left for later](docs/site/src/content/docs/reference/roadmap.md).

This is an original game in a classic genre. The courses, buggy, scenery, font, sounds and screens
are all our own; nothing is copied from any existing game.
