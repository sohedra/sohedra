# How the binding works

A component compiles to calls on Svelte's custom renderer (`src/elements/renderer.ts`). They change
a tree of plain nodes, and OpenTUI's objects follow that tree in the same process.

## Where code goes

| Folder          | Holds                                                          | May import               |
| --------------- | -------------------------------------------------------------- | ------------------------ |
| `src/shared/`   | What each element is, as data, and every message               | Nothing                  |
| `src/build/`    | Compiles components, for each host                             | `shared/`; never OpenTUI |
| `src/elements/` | The tree Svelte writes, and the OpenTUI objects that follow it | `shared/`                |
| `src/app/`      | `render`, `mount`, and what a component finds of its app       | `shared/`, `elements/`   |
| `src/terminal/` | What a component reads, hears and times from its terminal      | `shared/`, `app/`        |
| `src/surfaces/` | Content drawn elsewhere: portals, scrollback, plugin slots     | All of the above         |
| `src/keymap/`   | The adapter for `@opentui/keymap`                              | `shared/`, `index.ts`    |
| `src/testing/`  | `testRender`                                                   | `shared/`, `index.ts`    |

The build must not load OpenTUI, which is native code. So what an element is has two files:
`shared/elements.ts` for the build, `elements/kinds.ts` with the classes. Two files of `src/build/`
run with the app: `runtime-modules.ts` imports all of it, to share its modules with plugins, and
`component-swap.ts` shows a component's new version while you develop.

## Rules of the element tree

- **Our tree changes first,** then the objects follow it (`element-tree.ts`), and it decides what is
  destroyed. A call that fails leaves both trees the same.
- **An object can die at any time:** its renderer, a parent or an app destroys it. `isLive` is the
  one question asked before an object is touched.
- **An object is made when its node is inserted under a live one,** since Svelte sets attributes
  after it makes an element, and OpenTUI reads some options only in the constructor. The error of
  one goes to the `<svelte:boundary>` it was written in (`report` in `renderer.ts`), once Svelte is
  done with the nodes around it: a boundary removes its content at once.
- **Svelte removes nodes before it runs their cleanups,** so a removed element is destroyed one
  microtask later, unless it is back in the tree by then.
- **An option is written once:** by the constructor, or after the children when the constructor
  ignores it (`late`). An option that is taken back needs a default where OpenTUI has none for
  `undefined`.
- **State is followed past the attribute** (`followed-state.ts`): Svelte sets an attribute again
  only for another value, so an effect of the element's own watches the inside of an array, an
  object or a Svelte collection, and what a paint hook reads. It ends with the object.
- **Never `flushSync(callback)`** with a callback of the app's: if it throws, Svelte updates no app
  of the process until something else flushes.
- **What may call an app's listener goes through `duringWork`** (`element-node.ts`) **and is
  untracked.** OpenTUI emits events while the binding writes, inserts or destroys. An error in a
  listener is logged there, or it would end the app, and an event that is the user's (`ofUser`) is
  dropped. Untracked, since Svelte refuses a change to state while an `{#each}` inserts.
- **Loose text** goes into one anonymous `<text>` for each run between two block elements. The marks
  of a portal or a layer end a run too.
- **Each key finds the app as the one before left it** (`updateBeforeInput` in `render.ts`): a
  terminal sends several at once, and Svelte would update only after the last. The mouse has no
  place for it.
- **Many apps share a process.** App state is in Svelte's context, never in a module. Each app has
  its own boundary, or an error in one would stop the effects of all.

What is used of Svelte's internals is typed in `elements/svelte-internal.ts`, and for hot reload in
`build/component-swap.ts`.
