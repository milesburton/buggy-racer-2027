---
title: Developing
description: Commands, tests and how the screenshots are made.
---

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Format, lint, types, Markdown lint, unit tests with coverage |
| `npm run e2e` | Build, then play the game in Chromium |
| `npm run screenshots` | Build, then photograph the game into `docs/site/public/shots/` |
| `npm run build:site` | The published site: game, maps, screenshots and docs, in `dist/` |
| `npm run format` | Apply formatting |
| `npm run fallow:dead-code` | Look for unused code |

Node 24. Install the browser once with `npx playwright install chromium`. Set `PREVIEW_PORT` if the
default ports are taken.

## Tests

- `test/engine/`: the rules, and an autopilot run of every course by every branch.
- `test/ui/`: screen changes, input, address options and saved scores.
- `test/docs.test.ts`: every picture a page shows is one the scripts make.
- `e2e/`: full races with no console errors, pause, restart, saved best, forks, loops and touch.

## Screenshots: the pattern

No picture is taken by hand or committed. CI takes them all on every build and publishes them with
the docs, so they cannot go stale. The pattern has four parts and can be copied to another game.

1. **The game publishes its state** as `data-` attributes on the canvas (`mode`, `fork`, `loopIn`,
   `near`, `zone` and so on).
2. **The game can be asked for a situation** in the address: `?course=redrock&autopilot=ll&pace=0.5`.
3. **`scripts/screenshots/scenes.ts` says what** to photograph: a name, an address and steps such as
   "press Enter" or "until the state matches". It is the only part that knows the game.
4. **`scripts/screenshots/capture.ts` says how**: it serves the built game, runs each scene on a
   paused clock that it advances itself, and saves `<name>.png`.

The same build of the game gives the same pictures. A scene whose state never arrives, or that logs a
console error, fails the run and so the build. A unit test fails if a page shows a picture that no
scene makes.

Pages link to pictures by their published path (`/buggy-racer-2027/docs/shots/<name>.png`), and the
README by the full address.

## Conventions

Conventional Commits, enforced by a hook. The pre-commit hook runs `npm run check`.
