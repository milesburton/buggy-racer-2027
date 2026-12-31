---
title: Developing
description: Commands, tests and conventions.
---

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Format, lint, types, Markdown lint, unit tests with coverage |
| `npm run e2e` | Build, then play the game in Chromium |
| `npm run format` | Apply formatting |
| `npm run fallow:dead-code` | Look for unused code |

Node 24. Install the browser once with `npx playwright install chromium`. Set `PREVIEW_PORT` if the
default port for the browser tests is taken.

## Tests

- `test/engine/`: the rules, and an autopilot run of every course.
- `test/ui/`: screen changes, input mapping and saved scores.
- `e2e/`: a full race from title to result with no console errors, pause, restart, saved best and
  touch. It reads the game's state from `data-` attributes on the canvas.

## Conventions

Conventional Commits, enforced by a hook. The pre-commit hook runs `npm run check`.
