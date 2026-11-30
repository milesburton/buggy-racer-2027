# Buggy Racer 2027

> **Work in progress. This is a toy project**, built for fun and to experiment. Expect missing features, rough edges and breaking changes. Not production software.

A retro arcade off-road racer for the browser, in the style of mid-80s arcade cabinets. Race the clock
across the Saltpan Sprint: grab flags, jump logs, dodge boulders and reach each checkpoint for more time.

Play it: <https://milesburton.com/buggy-racer-2027/>

- **Arrow keys or WASD**: up to accelerate, down to brake, left and right to steer. **Enter** starts.
  **M** toggles sound.
- **Touch**: hold to drive, the left and right thirds of the screen steer, two fingers brake.
- Flags score points; collect the five colours in order (red, yellow, blue, white, green) for a bonus.
- Logs launch you into the air, clearing rocks beyond them. A rock tips you onto two wheels; a second
  one while tipped is a crash. Boulders and roadside scenery always crash you.

This is an original game in a classic genre. The course, buggy, scenery, font, sounds and screens
are all our own; nothing is copied from any existing game.

## How it works

- `src/core/` is pure and deterministic at 60 ticks per second. Courses are built from a seeded
  generator that always leaves one lane clear and spaces obstacles far enough apart to react.
- `src/core/autopilot.ts` drives the title-screen demo, and the tests use it to prove the course can
  be finished without crashing.
- `src/render.ts` is a classic pseudo-3D road: each segment is projected to a strip, nearest first,
  then sprites are drawn back to front. Everything is drawn at 320x200 and scaled up without smoothing.
- `src/art.ts` holds the pixel art and a 3x5 pixel font as text, checked by tests. Sounds are
  synthesised at runtime with Web Audio (`src/audio.ts`).

```
npm ci
npm run dev        # develop
npm test           # core and art tests, including an autopilot run of the whole course
npm run build      # dist/index.html (single file, works from file://)
```

## Standards

Same as Pebblefolk and ski-run: Conventional Commits enforced by a `commit-msg` hook, a `pre-commit`
hook running format, lint (no `any`, no `Math.random`), types, Markdown lint and tests. CI adds
coverage thresholds, the build, `npm audit` (high), a clean-tree check and a gitleaks secret scan;
deploy to GitHub Pages needs every one.
