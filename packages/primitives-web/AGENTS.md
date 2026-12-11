# @sohedra/primitives-web

The components on the web: one Svelte file per public part over core's stores. Private until it is
released.

- Read `contributing/architecture.md` (the component file set, parts, wiring, the public API) and
  `contributing/code.md` first. A part reads its store and wires the DOM; decisions stay in core.
- The public API is each component's subpath export and the root entry; a change to either is
  discussed first, and the export tests (`<x>.exports.test.ts`) pin it.
- **Tests** run in browsers with Vitest's browser mode, plus server rendering in Node:
  `scripts/test-slot.sh pnpm -F @sohedra/primitives-web test` (Chromium), `test:async`,
  `test:webkit` and `test:webkit:async`. `contributing/tests.md` has the kinds each component needs
  and the shared suites in `tests/conformance/`.
