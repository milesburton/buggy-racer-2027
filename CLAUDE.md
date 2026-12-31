# Buggy Racer 2027: conventions

This repository is public: no private hosts, addresses or infrastructure details.

- TypeScript, functional style: no mutation in the engine, no `forEach`, small functions.
- `src/engine/` is pure and deterministic; randomness comes from a seed.
- `src/render/` draws; `src/ui/` holds input, HUD, screens, audio and storage; `src/main.ts` only wires.
- `npm run check` before every commit. Conventional Commits with a scope.
- Explanations go in `docs/site/`, code comments stay short.
- Screenshots are generated (`scripts/screenshots/`), never taken by hand or committed.
- Original art, names and sound only. Nothing is copied from any existing game.

## Deliberate choices

| Usual rule | Here | Reason |
| --- | --- | --- |
| ESLint and Prettier | oxlint and oxfmt | Matches the other games |
| Coverage of canvas and DOM shells | Exercised by the browser test instead | They need a real browser |
| No mutation | `src/render` and `src/ui` hold canvas, DOM and audio state | Those APIs are stateful |
| Copy on every step | Course building fills one list in place | Copying thousands of rows is quadratic |
