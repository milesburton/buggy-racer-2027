---
title: Architecture
description: How the code is laid out.
---

| Folder | Holds |
| --- | --- |
| `src/engine/` | Pure rules: courses, routes, one-tick `step`, autopilot, progress. No DOM, no I/O |
| `src/render/` | Pixel art and drawing: road, scenery, structures, the 3D loop, buggy, text |
| `src/ui/` | Screen state, input, cabinet controls (`pads.ts` pure, `cabinet.ts` DOM), address options, HUD, screens, audio, storage, styles |
| `src/main.ts` | Wiring and the frame loop |
| `scripts/` | Route maps and screenshots for the docs |

## The loop of play

The race advances at a fixed 60 ticks per second however fast the screen refreshes. Each tick,
`ui/session.ts` takes the controls and returns a new session; `main.ts` plays the sounds, saves a new
best and draws.

## Courses and routes

A `Course` is a list of parts: a plain road, or a fork of two stretches. `buildRoute` lays it out as
one line of segments, given a side for each fork, so everything that looks ahead (collisions,
drawing, autopilot, progress) sees an ordinary road. Until the buggy reaches a fork the route follows
the side it is on; after that the choice stands. The two branches start straight and level, so
switching between them ahead of time is not visible.

## Forks on screen

The road not taken is a second ribbon beside the first. Both swing apart from where one road was, and
the whole view eases over to the chosen one as the buggy drives into it.

## Loops

In the engine a loop holds the buggy at its foot while it counts the distance round; fast enough at
entry and it completes, otherwise it drops off part way. On screen the strip-by-strip road cannot
draw a loop, so `render/project3d.ts` and `render/loop.ts` build it in true 3D. The same projection
draws it standing ahead (camera level). While the buggy is on it, `render/loopcam.ts` moves the
camera from behind the buggy out to where the whole ring shows, and places and rolls the buggy on it.

## Determinism

`step(race, controls)` returns a new race. All randomness comes from a seeded generator used while
building a course, so a course and a set of inputs always replay the same way.
