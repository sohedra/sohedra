# @sohedra/opentui

Svelte on [OpenTUI](https://github.com/anomalyco/opentui): Svelte's custom renderer drives OpenTUI's
renderables in the same process, on Bun or on Node.js. Apache-2.0, credits in `NOTICE`. Private.

- Read `CONTRIBUTING.md` § Code first, then [ARCHITECTURE.md](ARCHITECTURE.md): the folders, what
  each may import, and the rules of the element tree.
- The binding has the shape of the rebuilt Lynx binding's background side, without threads. That one
  is not in this repository yet; `packages/lynx` is the older one, with other files.
- **For the primitives,** the element is the handle `primitives-core`'s Platform gets:
  `compareOrder`, `contains`, `focus`. `elementOf` maps an OpenTUI object back to it.
- Every error or warning is an entry of `src/shared/messages.ts`, with a stable `code`.

## Updates and tests

- `@opentui/core` is pinned exactly: its minors and some patches break. A bump is a small port, and
  the tests decide whether it lands: the option sweep and `element-props.txt` show what changed.
- `tests/unit/` and `tests/integration/` run in Vitest on OpenTUI's test renderer. A test holds its
  component: `` svelte`<text>hi</text>` `` (`tests/helpers/inline-components.ts`).
  `random-trees.test.ts` compares any order of changes with what OpenTUI then has.
- `tests/e2e/` starts Node.js and, where it is installed, Bun.
- OpenTUI's core uses Node's FFI: each test file has a process of its own, with `--experimental-ffi`
  for Node.js before 26.13. For Node.js 26.4.0 and Bun, see `CONTRIBUTING.md` § Tests.
