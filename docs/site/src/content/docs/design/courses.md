---
title: Courses
description: The three courses, with a map of each route.
---

Maps run left to right and are drawn from the course data. Yellow bars are checkpoints, rings are
loops, brown is tunnel and blue is bridge. Lengths beside a fork are the length of that branch.

## Saltpan Sprint

Salt flat and red mesas. A forgiving clock. Clock at the start / added at each checkpoint: 40 s / 25 s.

![Route map of Saltpan Sprint](/buggy-racer-2027/docs/maps/saltpan.svg)

![Saltpan Sprint](/buggy-racer-2027/docs/shots/course-saltpan.png)

## Redrock Climb

Steep, twisting canyon. A tighter clock. Clock at the start / added at each checkpoint: 34 s / 24 s.

![Route map of Redrock Climb](/buggy-racer-2027/docs/maps/redrock.svg)

![Redrock Climb](/buggy-racer-2027/docs/shots/course-redrock.png)

## Breakwater Dash

A long coast road with sweeping bends and two checkpoints apart. Clock at the start / added at each checkpoint: 36 s / 31 s.

![Route map of Breakwater Dash](/buggy-racer-2027/docs/maps/breakwater.svg)

![Breakwater Dash](/buggy-racer-2027/docs/shots/course-breakwater.png)

## Adding a course

A course is a `CourseSpec` in `src/engine/courses.ts`: a list of plain roads and forks, checkpoints,
clock allowances, a theme, scenery and a seed. The seed places the obstacles, so a course is the
same on every visit. The tests then require that the autopilot finishes it by every branch without
crashing, and that the clock can be beaten at 70% of top speed.
