# @sohedra/opentui

Svelte on [OpenTUI](https://github.com/anomalyco/opentui): Svelte's custom renderer drives OpenTUI's
renderables in the same process, on Bun or on Node.js. Apache-2.0, credits in `NOTICE`. Private.

- Read `CONTRIBUTING.md` § Code first, and `packages/lynx/AGENTS.md`: this binding follows the Lynx
  binding's shapes, without its threads.
- Three programs: `src/shared/` is what the other two both know, the elements (`elements.ts`) and
  the messages, and imports neither OpenTUI nor Svelte; `src/build/` compiles components and loads
  them on Node.js (`node-hooks.ts`) and Bun (`bun-plugin.ts`); `src/renderer/` runs them, and
  `src/app/` is the package's entry: `render`, `useRenderer`, `onKey`, `elementOf`, and `mount` and
  `unmount` for a layer (a popup) in an element of a running app.
- **A host for the primitives.** The node is the element handle `primitives-core`'s Platform gets:
  `compareOrder` (a node out of the app after one in it), `contains`, `focus`. `elementOf` maps an
  OpenTUI object back to its node (an anonymous text to its element), for an event's target and the
  focused renderable. The npm name is `@sohedra/opentui`; the folder is `binding-opentui`, as every
  binding's is.
- **An app's lifetime is its renderer's.** `render` unmounts the app when the renderer is destroyed
  (Ctrl+C does that, and doesn't exit), and destroys a renderer it made when the app unmounts.
- `src/renderer/` is a tree of plain nodes, and an OpenTUI object for each node once it is attached
  under one that has one (`realize`, made by `make.ts`). Elements are OpenTUI's, by the names of its
  React binding.
- **The compile step** (`build/checks.ts`) fails on what it can see with its place: unknown tags,
  blocks in text, text where none goes, unknown events, any CSS. It writes a bare attribute as
  `={true}`, with a source map back (`build/edits.ts`).
- **Text is written as on the web.** Each run of text and inline elements outside a `<text>` goes
  into one anonymous `<text>` (`runs.ts`), regrouped after every insert, remove and blank-changing
  `setText`. Elements that take no text warn once.
- **Attributes** go through OpenTUI's own `setRenderableProp`, with the value written before; names
  arrive as written. Events arrive without `on` and keep their case.
- Every error the compile step or the renderer reports is an entry of `src/shared/messages.ts`, with
  a stable `code`.
- `@opentui/core` is pinned exactly: its minors and some patches break. A bump is a small port: the
  tests decide whether it lands.
- **Tests:** `tests/renderer/` drive the renderer as Svelte does, against OpenTUI's test renderer,
  and read the frame; `tests/app/` mount components with `render`; `tests/build/` compile markup;
  `tests/loaders/` run `tests/fixtures/app/` on Node.js and, where it is installed, Bun. OpenTUI's
  core is native code, through Node's FFI: each test file runs in a process of its own, with
  `--experimental-ffi` for Node.js before 26.13. CI runs them on Node.js 26.4.0 and with Bun (the
  `opentui` job).
