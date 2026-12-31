---
title: Courses
description: The three courses and how they are built.
---

| Course | Segments | Checkpoints | Clock at start / added |
| --- | --- | --- | --- |
| Saltpan Sprint | 1700 | 2 | 40 s / 25 s |
| Redrock Climb | 1650 | 2 | 22 s / 15 s |
| Breakwater Dash | 2100 | 3 | 18 s / 13 s |

A course is a `CourseSpec` in `src/engine/courses.ts`: sections of bend and hill, checkpoint
positions, clock allowances, a theme, the roadside scenery and a seed. The seed places the
obstacles, always leaving a lane clear, so a course is the same on every visit.

To add one, add a spec to `courseSpecs` and, for a new look, a palette in `src/render/themes.ts`.
The tests then require the autopilot to finish it without crashing; if it does not, try another seed.
The number keys and the tests expect three courses, so extend those too.
