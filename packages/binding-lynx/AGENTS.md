# @sohedra/lynx-next

The rebuild of the Lynx binding. `packages/lynx` is the reference: read it for behavior, and don't
change it for this work. Apache-2.0, credits in `NOTICE`. Private.

- **Imports point down:** the start files (`src/index.*`, `src/mount-page.*`), `src/page/`,
  `src/first-frame/`, `src/events/`, `src/elements/`, `src/lists/`, `src/gestures/`,
  `src/functions/` (the app's main-thread functions), then `src/common/` (`protocol/`: how a message
  crosses the threads; `lynx/`: Lynx's types, in its names). Types may point either way. A part uses
  the parts below it directly; add an interface only when a second production implementation exists.
- **Where code runs is in its name:** `*.bts.ts` on the background, `*.mts.ts` on the main thread;
  the rest runs on both and imports neither. Each thread is a TypeScript project seeing only the
  globals its `environment` files declare; only start files read them and pass them on. Tests run
  the real code and fake only Lynx.
- **The page** (`src/page/`): `CurrentPage`, `PageLifetime` and `TeardownStack`, written once for
  both threads; `PageBackground` mounts the root and sends patches, `PageMainThread` applies them to
  `ShownAndNextTrees`, keeping the old screen until the new mount's first patch.
- **State** lives in a class, on the thing whose end should clear it: a mount's on the mount, not on
  the page. A module has only a thread's page, the app's main-thread functions and ref ids. Data
  that crosses the threads is `readonly`. The rest is functions, in the file that uses them until a
  second one does.
- **Nothing ahead of its use.** A message comes with its receiver, a hook with a body, a Lynx type
  with a caller, an option with production code that sets it.
- **One listener per thread.** Only the page registers with the engine, the native side or the app;
  every other concept is owned by the page or a mount, and the page calls it.
- **Svelte.** Each concept keeps its own Svelte use. `svelte/internal/*` and `svelte/renderer`
  change in any minor: only files on the allow list in `.oxlintrc.jsonc` import them, and that list
  is the checklist for a Svelte bump.
- **Order.** A file: the types a caller passes, the entry function and its module state, the main
  class, then the functions only it uses. A class: fields (dependencies, then state), constructor,
  getters, public methods in lifecycle order, private methods in the order first called.
- **Files** are named for their main export: a class or a function. One with several is named for
  its topic (`ops.ts`).
- **Written from the design and Lynx's source,** never copied from `packages/lynx`: anything taken
  over has a Lynx source or a failing test. Comments: no headers, plans, other frameworks, packages
  or versions; cite a Lynx source path where its docs are wrong or silent.
- **Words:** Page, Mount, mount number, element tree. As a noun, "mount" means only the page's
  mount. A class is named concept first, then thread: `PageBackground`, not `BackgroundPage`.
