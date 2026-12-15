# @sohedra/primitives-web

The components on the web: one Svelte file per public part over core's stores. Private until it is
released.

- A part reads its store and wires the DOM; decisions stay in core. A new part, wiring or unit:
  `packages/primitives-core/ARCHITECTURE.md` § Parts, § Wiring and § Rules.
- The public API is each component's subpath export and the root entry; a change to either is
  discussed first, and `tests/index.exports.test.ts` pins it.
- **Tests** run in browsers with Vitest's browser mode, plus server rendering in Node:
  `scripts/test-slot.sh pnpm -F @sohedra/primitives-web test` (Chromium), `test:async`,
  `test:webkit` and `test:webkit:async`. `ARCHITECTURE.md` § Tests in core has the kinds each
  component needs or should have and the shared suites in `tests/conformance/`.
