# @sohedra/primitives-opentui

The primitives in the terminal, on [OpenTUI](https://github.com/anomalyco/opentui), through the
binding `@sohedra/svelte-opentui`. Private.

- It follows the primitives' layout (`packages/primitives-core/ARCHITECTURE.md` § Folders and files)
  and the mirror rule: `src/components/<x>/` and `src/foundation/<unit>/`, the units and names of
  core and the web. `readMove` turns a key OpenTUI parsed into the move core's stores read, as the
  web's `readMove` does for a DOM key.
- **The Platform** (`foundation/kernel/kernel-platform.ts`) is one per renderer, which a part
  reaches with `usePlatform()`: order and containment from the binding's nodes, frames from the
  renderer (one per batch, as the web's), and the focus record fed by the renderer's
  `focused_renderable`, which OpenTUI reports before the renderable's own `focused`.
- **OpenTUI only through the binding.** `src/` imports OpenTUI's types and nothing else of it; lint
  fails on a value import. Keys reach only the focused renderable, so a part that moves focus
  between items handles the keys on each item.
- **Tab moves through the whole app** (`foundation/kernel/kernel-tabbable.ts`), one listener per
  renderer, since OpenTUI has no Tab order. An element keeps the key with `preventDefault()`, or
  with `stopPropagation()` when OpenTUI should still act on it; a focusable element that is no tab
  stop now says so with `skipInTabOrder`, as roving items do.
- **`Part`** renders every part's box, as on the web: the part's own options on the tag, which a
  user's replace; what must stay the part's in `after`; `hidden` for hiding. A pressable part takes
  `useButton`, whose `after` has the box call `onPress`, the user's and then the part's.
- **State reaches `children` and `render`:** a terminal has no styling attributes, so the content
  styles itself from the state, and the box in a `render` snippet. Tabs.Indicator places its box
  over the active tab, measured in cells after each new layout.
- **A popup** draws in the binding's `<Portal>`, at the renderer's root (Popover.Portal), placed in
  cells with the screen as its boundary (`foundation/position`), again after each resize of the
  screen, the popup or its anchor. Its Root hears Escape on the renderer's keys, which reach the
  app's listeners before the focused element (claims prepended, answers appended), and presses at
  the root element they bubble to; a press on a cell no box covers reaches nothing.
- **Tests** (`tests/components/<x>/`, `tests/foundation/<unit>/`) draw on OpenTUI's test renderer
  and drive it with its mock keys and mouse, in Node with Vitest; components compile through the
  binding's renderer (`vitest.config.ts`). A click finds its renderable in the last frame drawn, so
  draw before one. Each file runs in a process of its own, with `--experimental-ffi` for Node.js
  before 26.13.
