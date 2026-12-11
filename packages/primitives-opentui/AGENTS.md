# @sohedra/primitives-opentui

The primitives in the terminal, on [OpenTUI](https://github.com/anomalyco/opentui). Private. So far
it holds the terminal's key map; components come with the OpenTUI binding's Platform host.

- It follows the primitives' layout (`contributing/architecture.md` § Folders and files):
  `src/foundation/<unit>/`, the units and names of core and the web. `readMove` turns a key OpenTUI
  parsed into the move core's stores read, as the web's `readMove` does for a DOM key.
- **No OpenTUI at runtime.** `@opentui/core` loads native code through Node's FFI; `src/` imports
  only its types, and lint fails on a value import. The tests load it, for its parser.
- Alt is OpenTUI's `option` (it also sets `meta` for Alt); Meta is `super`, which only terminals
  speaking the kitty keyboard protocol report.
- **Tests** (`tests/foundation/<unit>/`) feed what a terminal sends through OpenTUI's parser into
  the key map and on into core's stores, in Node with Vitest. Each file runs in a process of its
  own, with `--experimental-ffi` for Node.js before 26.13.
