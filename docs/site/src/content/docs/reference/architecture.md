---
title: Architecture
description: How the code is laid out.
---

| Folder | Holds |
| --- | --- |
| `src/engine/` | Pure rules: courses, one-tick `step`, autopilot, progress. No DOM, no I/O |
| `src/render/` | Pixel art and drawing: sky, road, scenery, buggy, text |
| `src/ui/` | Screen state, input, HUD, screens, audio, storage, styles |
| `src/main.ts` | Wiring and the frame loop |

## The loop

The race advances at a fixed 60 ticks per second however fast the screen refreshes. Each tick,
`ui/session.ts` takes the controls and returns a new session; `main.ts` plays the sounds, saves a new
best and draws.

## Determinism

`step(race, controls)` returns a new race. All randomness comes from a seeded generator used while
building a course, so a course and a set of inputs always replay the same way.

## Drawing

Each road segment is projected to a horizontal strip, nearest first, then sprites are drawn back to
front, scaled by distance. The canvas is 320x200, scaled up without smoothing.
