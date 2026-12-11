# @sohedra/primitives-core

The components' state and decisions, without the DOM: one store per component and the units they
share. Every platform package renders them. Private until it is released; internal even then.

- Read `contributing/architecture.md` (the layers, the unit map, stores and deps, the Platform
  contract) and `contributing/code.md` first. Core never names a DOM global or a platform's own API:
  what it needs comes from the platform (`foundation/kernel`), and `pnpm lint` checks it.
- `src/` compiles at ES2019 without the DOM library, Lynx's level; the tests, which name a few DOM
  types for fake events, are checked apart (`tsconfig.tests.json`).
- A rules file (`<x>-rules.ts`) holds no runes and imports other units' leaf files, never an
  `index.ts`: Lynx's main thread loads it.
- **Tests** (`tests/components/<x>/`, `tests/foundation/<unit>/`, helpers in `tests/kit/`) run the
  stores in Node on the fake platform: `pnpm -F @sohedra/primitives-core test` and `test:async`. A
  change here runs both in full before it merges.
