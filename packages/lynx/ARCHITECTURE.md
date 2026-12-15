# Architecture

How `@sohedra/lynx` runs Svelte on Lynx. The folders of `src/` and what each may import are in
[AGENTS.md](AGENTS.md); the binding's words are in [GLOSSARY.md](GLOSSARY.md).

## Two threads

Lynx runs a page on two threads, which talk only by messages. Svelte and the app run on the
background thread; the main thread draws Lynx's elements, runs main-thread functions and, for the
first frame, runs the page the way Svelte's server would, before the background starts. The
background's first patch then adopts those elements, as hydration does. So every module a page
imports also loads on the main thread, where `BROWSER` from `esm-env` is false and no effect runs.

- Svelte's custom renderer on the background keeps the page's tree and sends its changes as
  operations, one patch per channel send, after the page's promise jobs. The main thread applies
  each patch and flushes its tree once for it.
- A file both threads load reaches thread-specific code only through a package entry that resolves
  by thread (`worker` is the main thread), never by a relative path.
- Each folder of `src/` is one program and names its thread's globals only in its `globals.ts`.
- Svelte's internals are touched only in `src/svelte/`, and every touch is a row of its
  `manifest.ts`, which a contract test checks.

## The Svelte minor

Svelte's custom renderers are experimental and a minor may break them, so a Lynx package's Svelte
peer range ends at a minor (`~5.61.0`). To support the next one, widen the range
(`~5.61.0 || ~5.62.0`) on a branch, update the dev copy, and merge once the tests and the manifest
checks pass: a failing manifest row names what to revisit.

Custom renderers lack element `bind:` other than `bind:this`, `transition:`, `in:`, `out:`,
`animate:`, `{@html}`, `on:`, `<svelte:window>`, `<svelte:document>`, `<svelte:body>`,
`<svelte:head>` and `css: 'injected'`. Code for Lynx doesn't use them, offer them or build stand-ins
for them; the build refuses what it can see.

## Tests

`tests/`, grouped by kind with a subfolder per source area, on Rstest; the Vitest preset's own
projects run in Vitest.

| Folder      | Holds                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------ |
| `threads/`  | Both threads of a page on the engine fake. `GENERATED_RUNS=500` tries more generated pages |
| `unit/`     | One module at a time                                                                       |
| `build/`    | Production, development and CLI builds of the fixture apps, and the size budgets           |
| `library/`  | Components tested through `@sohedra/lynx/testing`, as a component library would            |
| `contract/` | Rules about the source, the repository, the pinned Svelte build and the engine spec        |
| `types/`    | Checked by `pnpm check`, not run                                                           |

The engine fake has only what a device has, cites Lynx per behavior, and throws where a behavior is
unverified. The size budgets cover each thread's runtime alone and a minimal page's scripts: growth
there usually means code leaking from one thread to the other, so raising a budget is a deliberate
change, explained in its pull request.

```sh
scripts/test-slot.sh pnpm -F @sohedra/lynx test
scripts/test-slot.sh pnpm -F @sohedra/lynx test tests/threads
pnpm -F @sohedra/lynx check
```
