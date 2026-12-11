# Svelte expert: decisions

What's already decided about the primitives' Svelte, and what's known and open. The expert never
re-raises a **Settled** item as a finding.

Last reviewed: `b99cb607` (2026-12-11, Combobox's typing and inline blur moved to core; Menu's
submenu filter close and Clear's disabled value moved to core on its branch; terminal Popover and
the binding's layer mount on the terminal Popover's branch at `a1403381`). Until a review moves it,
`scripts/expert-scope.ts` reports what changed since.

## Settled

- **One store per component, built as `new XStore(props, deps)`,** with five numbered sections, a
  pure constructor and intents as the only writers. A class per part was weighed and refused: each
  would need its platform twin.
- **A wiring returns props with its attachment inside,** under a key made once, so one spread
  applies everything. `{ props, attach }` was weighed and refused: two things to apply, and one can
  be forgotten.
- **A part's state object is built in core,** so the web and Lynx render the same object.
- **Shared Portal, Backdrop, Positioner, Arrow and Viewport are shared parts,** rendered under each
  component's own name. A part whose only node is one component adds no hydration marker.
- **No definition object per part,** and no generator. Consistency comes from the types, the tests,
  the twins (Switch, Popover) and the repository's checks.
- **File names are kebab-case, Svelte components too.**
- **Rule functions and intents keep their arguments;** they are not moved to options objects.
- **Messages name the parts the user wrote**
  (`Sohedra: <Popover.Trigger> must be placed within <Popover.Root>.`), never a store or a context.
  Every message starts with `Sohedra: `, through core's `warn` and `error`, and each text logs once;
  a throw is the same in every build. The primitives keep no message catalogue.
- **Wiring has two forms:** the store form, and the options form for a trigger-side wiring whose
  popup a handle can swap. Forcing one form would rebuild the wiring on every swap.
- **Two props types:** `Props` for what reaches `Part`, Svelte's element attribute types for what
  spreads on a plain element. One type would need a cast at every plain element, because of the
  symbol attachment slot.
- **Native listeners where `on()` is unsafe:** pointer, touch and wheel listeners that must be live
  at once, and non-capture listeners on portalled elements outside the app root.
- **A popup's inner wirings take one `PopupView`,** not a view type per wiring.
- **A trigger's data reaches its popup one update late, on purpose:** read straight from the trigger
  registry, an async content load would hold the whole trigger change, so the popup would stay on
  the old trigger instead of moving and showing the old content while the new loads.
- **The web's store element type stays `Element`.** `HTMLElement` would narrow the public
  `…ChangeEventDetails["trigger"]`; the casts to element types that remain are design-bound.
- **A handle's store is off its public type,** behind symbol keys.
- **Exports are explicit,** with no wildcard. The web has no `./foundation/<job>` subpaths: nothing
  outside imports its wiring.
- **The 500-line limit is a lint error** (the root config denies warnings). A file that is one idea
  keeps its disable comment, with the reason; the others split by idea.
- **Real `userEvent` works under fake timers** when only the clocks are faked; the conditions are in
  `contributing/tests.md`.
- **Component-to-component imports are a written list** (`contributing/architecture.md` § Imports),
  held by lint where it can. No second entry file per component.
- **No slot marker in the primitives.** The registry sets `data-slot` on the web and a slot class on
  Lynx.
- **No loading state in the primitives:** no built-in `<svelte:boundary>`, no `pending` prop, no
  `$state.eager` on triggers (an `aria-expanded` would claim a popup that isn't in the document).
  The registry owns the boundary and its skeleton; docs show the user-side boundary.
- **Not used in the library:** `<svelte:boundary>`, `fromAction`, `$host`, `hydratable` (ids come
  from `$props.id()`), element `bind:`, transitions and animations (Lynx can't have them).
- **A handler written after the spread in a `render` snippet replaces the part's own.** Documented,
  not fixed.
- **The focus manager stays one file:** one idea, a popup's focus on open, while open and on close.
- **While there are no users,** a public change needs the maintainer's word and an updated API
  snapshot, and no deprecation period.
- **Size budgets are a smell detector,** for side effects and dead code. Growth from design needs no
  decision.
- **Initial focus waits for `tick()`,** not one microtask, so content behind an already-resolved
  `await` in a boundary exists when focus moves (Svelte 5.59).
- **A `…Store` is built by a part.** A block a store owns may share the store's `(props, deps)`
  shape and sections, and is a plain noun (`ListValue`, `ActiveTrigger`). `PopupStore` is the one
  exception until popups split into units; `pnpm lint` checks the rest.
- **File names repeat across packages by design:** core's `hover-popup.ts` (`PopupHover`) and the
  web's `hover-popup.svelte.ts` (`useHoverPopup`) follow the `<folder>-<idea>` rule, and so does
  `dismiss-dismissal.svelte.ts`.

- **The web's focus record is a mirror the platform pushes into,** not live DOM reads through
  `createSubscriber`. Live reads would drop the module state, but Lynx can only push, and one model
  for every host is the record's point.
- **`TextDirection` stays in core's kernel** though core takes `rtl`: both platforms'
  DirectionProvider share it as public vocabulary.
- **A block's deps name its services** as `platform: Pick<Platform<T>, …>` (several) or one named
  service (`scheduler: Scheduler`), and a part takes its own from the platform (the web passes
  `webPlatform`), never its root's. Nothing types a part's services as its root's; a platform that
  hands them different objects has its own bug.
- **A block's private field keeps what it reads after its constructor:** `#focus: FocusService<T>`
  when that is all (`ViewportActivity`), `#platform: Pick<…>` when it reads several.
- **An option's type may leave out `| undefined`** (`startAt`'s `ignoreScrollable`, Toast's
  `measureHeight`): no package turns on `exactOptionalPropertyTypes`, so both forms accept the same.
- **A Root hands its handle the scheduler on attach,**
  `connectHandle(store, { handle, scheduler })`, and each kind with a handle keeps a `#scheduler`
  for it. The options object is right for a getter and a service; `HANDLE_ATTACH` stays
  core-internal (core's `foundation/popup` subpath only, never re-exported by the web), so its new
  parameter changes no public API.
- **The web's `PopupRootDeps` carries the whole `Platform`,** and each kind's deps narrow it: Menu,
  Combobox and Select redeclare a wider `Pick` over `PopupStoreDeps`, which the compiler checks.
- **A detached trigger's focus opening runs on the page's platform:** a delayed open started before
  a Root attaches opens that Root if focus is still on the trigger (pinned in
  `focus-opening.svelte.test.ts`). A hover delay started while detached still never fires; hover
  timers are the inert store's.
- **The roving deps keep the name `modifierKeys` for `MoveModifier[]`:** renaming it to `modifiers`
  would touch the seven `RovingFocus` constructions for a name alone. The web's `readMove` has no
  unit test of its own: the component keyboard tests drive it, and core's tests cover the moves.
- **OpenTUI's `test:async` turns async mode on with a setup file** (`tests/setup-async.ts`), as
  core's does: its tests load no compiled component, so the compiler option alone wouldn't reach
  them.
- **A Lynx Root with no transitions keys its frame effect on `open` as well as `mounted`**, so a
  close after the opening completed still unmounts the popup.
- **On Lynx, a Popup mounts its layer with `mount(…, { context: getAllContexts() })`**, the stand-in
  for a portal.
- **Core places popups: `place(request, measure)`.** `PositionMeasure` is Floating UI's `Platform`
  plus `PlatformPositioning`; each platform writes its own in `position-measure.ts`. On the web the
  request is a snapshot, as every placement option is watched and supersedes a computation in
  flight; only the measure's options stay live. The web measure sets `_c`, the DOM platform's
  per-computation cache, as core's `computePosition` doesn't.

## Known and open (don't report again, check whether fixed)

- **OpenTUI Tabs.Indicator** moves only on a resize of the list or a tab (OpenTUI refuses layout
  listeners below the root), so a move without a resize (a new `gap`) leaves it behind, as on the
  web.
- **OpenTUI Tabs:** a change made by focus (`activateOnFocus`) carries no event; `hidden` reads the
  element's own renderable, not its ancestors'.

- **OpenTUI binding: svelte-check flags camelCase attributes** (`<box backgroundColor>`): svelte2tsx
  lowercases element attributes outside the `foreign` namespace, which Svelte 5 refuses. Needs a
  decision (lowercase aliases in `types/elements.d.ts`, or a svelte2tsx change) and a svelte-check
  run over a fixture; `<box />` warnings go with a documented `svelte.config.js`.
- **OpenTUI binding: the loaders drop Svelte's compile warnings** and read no `svelte.config.js`, so
  `experimental.async` can't be turned on.
- **OpenTUI binding: `render` doesn't return the component's exports**; an API decision for the
  owner.
- **OpenTUI binding: on Bun, a `.svelte.ts` file's stack lines are off:** `Bun.Transpiler` drops
  lines and the map points at its output.
- **OpenTUI binding: `useRenderer().width` isn't reactive**; a `createSubscriber` terminal size
  would be.

- **A server-rendered Switch has no accessible name until it hydrates.**
- **`<Popover.Popup id={null}>`** (Svelte's attribute types allow `null`) renders no id while the
  claim falls back to the generated one, so `aria-controls` names an id nothing has. `null` and
  `undefined` should both keep the generated id.
- **Casts that can be false:** event targets read `as Element` and event types narrowed by a cast
  (`MouseEvent` to `PointerEvent`) need runtime checks, each with an edge-case test.
- **A WebKit flake:** Popover's "multiple triggers › allows controlling the open state and active
  trigger programmatically" (contained and detached) fails now and then in full WebKit runs.
- **Tree snapshots don't show `aria-readonly` or `aria-required`;** those stay direct attribute
  checks.
- **`.ssr` tests run in Node only,** so a server check that needs a browser lives in `.hydration`.
- **A focus leave's user callbacks run inside a Svelte flush:** OTP Field and Slider decide a leave
  from the focus record's `watch` when it waits for the record to settle, so a throwing `validate`
  surfaces as an effect error, not a listener error.
- **The web focus record adds its window listeners again on a hot reload** (dev only).
- **The web focus record starts with the window focused** and learns otherwise only from a `blur`:
  toasts mounted in a background tab keep their timers. Reading `document.hasFocus()` in the top
  window when the first part attaches would fix it; the browser tests run in a frame, so it waits
  for a way to test it.
- **A focused element removed while the part around it stays** keeps the web record on a detached
  node in WebKit; `within()` is false for it, so no decision goes wrong.
- **Svelte changes to watch:** sveltejs/svelte#18957 (an effect that calls `flushSync` in async mode
  tracks what the commit reads, and may throw: keep the `untrack` around such a `flushSync`) and
  sveltejs/svelte#14784 (`untrack` would stop allowing writes inside deriveds and templates).
- **The list trigger reads a click's pointer type behind `instanceof PointerEvent`,** which is false
  for an event from another window: a touch tap on a Menu trigger in an iframe reports no type and
  skips the touch close guard. `getPointerType(event)` alone fixes it, with an iframe test.
- **`isVirtualClick` and the list trigger's `pressType` keep the raw `pointerType`** on purpose:
  they tell `""` from `undefined`. Don't normalize them with `getPointerType`.
- **The web reads `DirectionProvider`'s context two ways:** most parts through
  `DirectionContext.current().direction`, OTP Field, Slider, ScrollArea and Toast through
  `useDirection().current`. Both follow the provider; one internal form would do.
- **Number Field gets its locale service three ways** (root, text entry, stepper), each parsing with
  it. A root `parse(text)` the others call would leave the stepper only a scheduler.
- **`PopupTree.children` returns descendants, not children:** every open one at any depth, all of
  them with `{ includeClosed: true }`. `descendants` would name it.

## Revisit

Nothing yet.
