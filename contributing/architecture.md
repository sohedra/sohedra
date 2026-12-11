# Architecture

How the code is shaped: the packages and what each may import, the binding's two threads, and the
primitives (a core without the DOM, one package per platform, and the registry on top). Read it
before you add a package, a component or a unit.

## Packages

| Package                                         | Holds                                                           | May import                                                      |
| ----------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| `modules/<name>`                                | A Lynx module any Lynx app can use, whatever its framework      | Nothing of this repository. Its `svelte` subpath imports Svelte |
| `packages/lynx` (`@sohedra/lynx`)               | The binding: Svelte's custom renderer on Lynx, its build, tests | Nothing of this repository                                      |
| `packages/binding-opentui` (`@sohedra/opentui`) | The binding for OpenTUI in the terminal, its loaders, tests     | Nothing of this repository                                      |
| `packages/primitives-core`                      | The components' state and decisions, for every platform         | `svelte`, `svelte/reactivity`, `esm-env`, `@floating-ui/core`   |
| `packages/primitives-web`, `primitives-lynx`    | The components on one platform                                  | Core; Lynx's also the binding                                   |
| `packages/primitives-opentui`                   | The components in the terminal: so far Tabs                     | Core, the binding, and OpenTUI's types only                     |
| `playgrounds/<name>`                            | Apps that run the packages on a phone, a browser or a terminal  | Any package                                                     |

- A package that runs on more than one platform says so in its manifest, as
  `"sohedra": { "runsOn": ["web", "lynx"] }`, and never imports a binding: it uses Svelte's own APIs
  and `esm-env`. `pnpm lint` checks it against every binding in `scripts/platforms.ts`
  (`scripts/shared-packages.ts`).
- A binding is the one kind of package that touches Svelte's custom-renderer API or Svelte's
  internals. The OpenTUI binding runs in one process, with no threads: its `AGENTS.md` has its
  shape.
- Every package has its own `tsconfig.json`; the root has none, so the editor and `svelte-check`
  read each file with its own package's settings. A Lynx package sets
  `"svelteOptions": { "namespace": "svelteLynx" }` there, and its `svelte.config.js` uses the
  binding's config (`@sohedra/lynx/config/svelte`).
- A package's own settings live in it: build output in its `.gitignore`, anchored (`/lib/`, since
  `lib/` also hides SvelteKit's `src/lib/`), and lint rules in its `.oxlintrc.jsonc`, extending the
  root's. oxlint reads their globs from the package. Which folder may import which is set there
  (`no-restricted-imports`, and `import/no-cycle` everywhere), so a wrong import fails `pnpm lint`.

## The binding and Lynx's threads

Lynx runs a page on two threads. Svelte and the app run on the background thread; the main thread
draws Lynx's elements, runs main-thread functions and, for the first frame, runs the page the way
Svelte's server would. Read `packages/lynx/AGENTS.md` and `packages/lynx/GLOSSARY.md` before you
change the binding.

- A file both threads load reaches thread-specific code only through a package entry that resolves
  by thread (`worker` is the main thread), never by a relative path.
- Each folder of the binding's `src/` is one program and names its thread's globals only in its
  `globals.ts`.
- Svelte's internals are touched only in `packages/lynx/src/svelte/`, and every touch is a row of
  its `manifest.ts`, which a contract test checks.
- **The Svelte minor.** Svelte's custom renderers are experimental and a minor may break them, so a
  Lynx package's Svelte peer range ends at a minor (`~5.59.0`). To support the next one, widen the
  range (`~5.59.0 || ~5.60.0`) on a branch, update the dev copy, and merge once the tests and the
  manifest checks pass.
- **What custom renderers lack:** element `bind:`, `transition:`, `in:`, `out:`, `animate:`,
  `{@html}`, `on:`, `<svelte:window>`, `<svelte:document>`, `<svelte:body>`, `<svelte:head>` and
  `css: 'injected'`. Don't use them, offer them or build stand-ins for them.

## Primitives

Headless, unstyled, accessible components. `primitives-core` decides; `primitives-web` and
`primitives-lynx` render. Components move in on the web and in core first; Lynx follows, with the
web as its reference: a Lynx part has every part and prop of its web twin that the platform allows,
and says in its doc comment why it leaves one out. Words are defined in [glossary.md](glossary.md),
and [concepts.md](concepts.md) lists the rules, flow by flow and unit by unit, each with its twin
and its check.

**Where the code is.** This section describes the code as it is. Each rule lands with its check, and
a place that doesn't follow it yet is in the check's list of known failures, with a reason or
"todo:"; the list only shrinks.

**Rule strength.** A rule is a **MUST**, a **SHOULD** or a **MAY**. A MUST bends only for something
outside our control (a platform limit, Base UI's behavior), named in its check's list. A SHOULD is
the default: code may depart from it when that buys something real, with the reason in the check's
list or the code. A MAY is allowed, not required. A number in a rule is a signal to look, not a
limit.

| Strength | Rules                                                                                                                                                                                                                |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MUST     | Core names no DOM type and no platform; a rules file reaches no runes; the public API is Base UI's; `.svelte.ts` exactly when a file uses runes                                                                      |
| SHOULD   | Imports point down, with no cycle, types included; a component imports another only from the written list; a block names the platform services it uses; folders stay flat; every other rule unless it says otherwise |

### The library in one page

- **Core decides, a platform renders.** `primitives-core` holds state and every decision and knows
  no platform. A platform package (`primitives-web`, later `primitives-lynx`) renders Base UI's
  parts: they report what they see as plain facts and carry out what core decides.
- **The platform** is one object, `Platform`, with synchronous services: `scheduler`, `order`,
  `tree`, `focus`, `locale`, `form`, `events`. A block names the services it uses.
- **Units** are the shared behaviors, one folder each under `foundation/`, the same name in core and
  on each platform. A unit imports only units in lower layers.
- **Components** are Base UI's, one folder each under `components/`, built from units. A component
  imports another only where it is built on it or sits in it (a written list).
- **A store** is a runes class in core that holds state: `new XStore(props, deps)`, five numbered
  sections, changed only by its intents and commands. A part builds its component's store and
  renders from it. A popup component owns a `PopupStore`, set up by its own behavior row.
- **Contexts** hand a part what it sits in. **Rules** files hold pure decisions. **Ten flows** say
  how anything moves, each one way ([concepts.md](concepts.md)).
- **Exceptions** are named next to their rule, justified by something outside our control, known to
  the checks, and rare. One that recurs is a missing unit or flow.
- **Checks.** Every rule has a script that fails when code breaks it.

### Principles

1. **One explanation.** Structure exists to keep the page above true everywhere. A change that makes
   it longer or less true is the wrong change.
2. **Split by platform, not by framework.** Other UI libraries are references for behavior and for
   state on one platform. Platform-split systems (Flutter's federated plugins, Kotlin Multiplatform,
   .NET MAUI) are the references for platform halves.
3. **Base UI decides behavior.** Where Base UI has a shared internal module, a unit lines up with
   it, so a port maps one upstream module to one unit (§ Lining up with Base UI).
4. **Narrow.** A block reaches only what its deps give it, and a platform service by name.
5. **One direction.** A unit imports nothing above its layer, types included.
6. **One way per flow.** Flows may differ from one another; one flow never works two ways.
7. **The platform decides what it owns.** Where a platform already recognizes something (a long
   press, gesture ownership, a native presentation), it reports the result as a fact, and core
   doesn't decide it again.
8. **No silent exceptions,** and **rules land with checks,** each with its strength.

**Scope.** Primitives are components and the units under them. Routing belongs to the router; URLs,
sharing and media capture to the registry or the app.

### Layers of code

| Layer      | Where                                                   | Decides                                                                                                      | May import                                                                   |
| ---------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Core       | `primitives-core`                                       | State, rules, every decision                                                                                 | `svelte`, `esm-env`, `@floating-ui/core`                                     |
| Platform   | `primitives-web`, `primitives-lynx`                     | Nothing: wires facts in and effects out                                                                      | Core; Lynx's also the binding                                                |
| Components | Each platform package's `components/`                   | Nothing: Base UI's parts                                                                                     | Their core component, their platform's units, core units for types and rules |
| Page       | `page/` in core and on each platform, as opt-in entries | Page-wide behavior: the agent bridge, observing changes; later history, overlays opened from code, shortcuts | Components, through their agent descriptions                                 |
| Registry   | Sohedra UI                                              | Nothing: styles and composes                                                                                 | The platform packages                                                        |

**Core is internal.** It is published only because the platform packages depend on it, and nothing
outside the repository should import it. The platform packages are the public API.

### Core decides; a platform wires

- Core holds the stores, the rules, the popup pipeline, each popup component's behavior row and the
  types. It names no element, no DOM type and no web global, and targets ES2019 (`lib: ["ES2019"]`,
  no DOM library). Its lint config refuses the globals by name.
- A platform tells core what it saw as plain facts (`"mouse"`, a size, an element handle, "the press
  began here"), and core decides what that means. How a platform learns a fact stays in it.
- A finding on Lynx changes core only if the change is right for the web too. An addition to core is
  fine when it takes nothing away from the other platform.

### Units

A **unit** is a folder under `foundation/`, the same name in core and on each platform. Folders stay
flat: the layers are in the table below and in the layer check, not in paths. A unit imports only
units in lower layers, types included (`scripts/primitives-layout.ts`). A unit exists on a platform
when it has code there; a platform-only unit takes the layer just below what uses it.

Status: a **planned** unit is added with its first user; until then its row says what it will take
over. Units named for later components (`drag`, `date`, `files`, `editor`, `color`, a tree
collection) get their rows when those components arrive.

### Unit map

Every `foundation/<unit>/` folder. A new unit, or a file that fits no unit's line, adds or changes
its row in the same change: `pnpm lint` fails on a unit without one.

| Unit          | Layer | For                                                                                                                                                                                 | Holds (core / web)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kernel`      | 0     | What every store and every part uses                                                                                                                                                | Core: contexts, ids, logging, change details and reasons, `Bound`, `Controllable`, `ClaimedValue`, `RegisteredViews`, `CommittedValue`, `watch`, `keepShallowEqual`, `Timeout`, `HeldKey` (a held key's auto-repeats), calling a user's callback, the Platform contract and the facts a platform passes in (pointer types and the mouse-like check, event types, key input), the open-change details and instant type. Web: the web platform and the page's shared values, `Part`, props merging, attachment props, refs, styles, state attributes, server-safe props, change details, event facts, pointer capture, synthetic clicks, DOM and shadow-DOM queries, tabbability, the focus queue, the user agent, visually hidden styles, the style that hides a native scrollbar (a list's or a ScrollArea's), the text direction (`useDirection`), the Content Security Policy settings, claimed ids (`attachClaim`, `useClaimedId`) |
| `focus`       | 9     | A popup's focus                                                                                                                                                                     | Core: the trigger focus guards, opening a popup on its trigger's keyboard focus (`FocusOpening`). Web: the focus manager, the open method, `useFocusOpen`, the trigger guards, focus guards, focus history, marking outside elements, tabbability of a popup, the markers the popup wiring finds elements by. Each unit of the popup stack reads a popup through its own view over `PopupBaseView` (`FocusPopupView`, and the same in dismiss, hover and position)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `move`        | 1     | F9: what an input means along a place: an arrow (kept physical), the first or last item, a page up or down, with the modifiers held                                                 | Core: the moves (`MoveInput`) and where one steps along an orientation (`getMoveStep`). Each platform: its key map (`readMove`). Spatial only: Enter, Space, Escape and Tab stay with their units. Converting: takes over the key names in core's collection and list rules and in OTPField, NavigationMenu and NumberField.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `number`      | 1     | Core only (no platform code yet): numbers formatted, parsed and placed in a range                                                                                                   | `formatNumber` and `parseNumber` through the platform's locale service with the symbols a locale renders, `clamp`, `valueToPercent` and `percentInRange`, and the step rules (`toValidatedNumber`: snapped to a step grid, clamped, cleaned of floating-point noise; `roundValueToStep` and `getDecimalPrecision` for a value placed on the grid)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `presence`    | 1     | Whether a part is mounted and where its transition is                                                                                                                               | Core: `Presence`. Web: waiting for animations, the exit attachment, the transition-status hooks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `scroll`      | 1     | Scroll facts (position, edges, settled, the visible range of a recycling list) and effects (into view, to an index or key) with a pushed completion                                 | Planned, from ScrollArea's math, `composite`'s scrolling into view and `gesture`'s scroll edges. Adds a `scroll` service to `Platform`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `text`        | 1     | A text value under edit: caret and selection range, paste, IME composing, inline completion                                                                                         | Planned, from `NumberFieldTextEntry` and `OTPFieldTextEntry`; then Input, PasswordField, Combobox, Autocomplete and filter inputs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `button`      | 2     | Web only (button semantics are DOM keyboard and focus work): pressable parts                                                                                                        | `useButton`, `InCompositeContext` (whether a part sits in a composite widget, set by every composite root)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `gesture`     | 2     | Swiping a popup away: the per-move math, the release, the scroll edges a swipe starts from                                                                                          | Core: the swipe and its session (plain records and pure functions run on every move), the release velocity, the scroll edges, `SwipeDismissal` (whether a swipe runs and its direction), `FrameChannel` (a value that changes every frame, outside `$state`). Web: an element's current transform, the scrollable elements a swipe starts in or leaves alone, the marker that keeps a press from swiping                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `indicator`   | 2     | An indicator that animates out before it unmounts                                                                                                                                   | Core: `IndicatorStore`. Web: the shared `Indicator` part                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `press`       | 2     | A press held on a button that repeats its step                                                                                                                                      | Core: `PressAndHold` (a press steps at once, then repeats until released; a touch waits to tell a hold from a scroll). Web: `usePressAndHold` and the window listeners a hold needs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `collection`  | 3     | A component's items in document order, and typing to jump to one                                                                                                                    | Core: `OrderedItems` (the items' order, their facts, index guesses before they register), `CollectionItem` (one item's place), the step rules over the items, `Typeahead`. Web: an item element's registration, what the web knows of an item and the active item's marker, watching the items' order, the typeahead handlers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `form`        | 3     | What a form control shares with its field, fieldset, form and labelable                                                                                                             | Core: the field link, control id, control labels, the `CheckedControl` block of the three, validity, the labelable store, null contexts, the value a hidden input submits. Web: the form contexts, `useCheckedControl`, `useFieldValueControl` and the value controls' two halves (`attachFocusTarget`, `useFieldNativeInput`), the input registration, validation props and native reset they share, the label fallback, the validity's styling hooks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `selection`   | 4     | Single and multiple selection, item equality, value labels, serialization; a keyed `isSelected(key)` per item                                                                       | Planned, from `list`'s selection rules and Select.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `composite`   | 5     | A roving tab stop: one item of a group holds the tab stop, and the arrows move it                                                                                                   | Core: `RovingFocus` (the highlight, its seed from the active item, the tab stop guessed before the items register, the skipped items) and the step rules (orientation, wrapping, Home and End). Web: `useRovingFocusRoot` and `useRovingFocusItem`, `CompositeRootContext` (the roving tab stop around a part), the caret a move carries, scrolling an item into view. Core: which moves a composite widget acts on (`isRovingMove`). Web: the stop that keeps their keys inside a popup (`createCompositeKeyStop`)                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `popup-base`  | 6     | What every popup unit reads of a popup, and the tree of nested popups                                                                                                               | Core: `PopupBaseView` (each interaction unit adds its own view over it), `PopupTree`, `BubbleAnswers`, `OpenChangeFacts`, `PopupEvents`. Web: the tree's contexts (`PopupTreeContext`, `PopupNodeContext`) and `INERT_MARKER`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `dismiss`     | 7     | Closing a popup with Escape, a trigger press or a press outside it                                                                                                                  | Core: `Dismissal`, the dismiss rules and the layers open popups stack in. Web: the Root's document listeners, the trigger's and the popup's handlers, Escape, where a press began, the inside markers (of a popup's ancestors, or of the popup a tooltip is rendered in)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `focus-open`  | 6     | Opening a popup when its trigger takes focus                                                                                                                                        | Planned, from `focus`: `FocusOpening` and `useFocusOpen`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `focus-scope` | 6     | Where focus goes when a popup opens and returns when it closes; the trap and the guards                                                                                             | Planned, from `focus`: the focus rules, the focus manager, the guards, marking outside elements.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `hover`       | 8     | Opening and closing a popup by hovering                                                                                                                                             | Core: `HoverOpening`, `TriggerHover`, `PopupHover`, the hover rules, the safe polygon. Web: `useHoverTrigger` and `useHoverPopup`, the styling hook of a trigger hover never opens from                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `portal`      | 10    | Web only (core has no portal code): moving a popup's subtree elsewhere                                                                                                              | The portal wiring (`useFocusPortal`, and `usePortalMove` for a popup that takes no focus), `PortalElements` and its context, the shared `PopupPortal` part                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `position`    | 7     | Placing a popup against its anchor                                                                                                                                                  | Core: placement rules, the positioning steps (on `@floating-ui/core`, imported only here), `PositionerStore` (which also remembers a move to another trigger), `ViewportContent` and the viewport rules, `CursorTracking` (a popup that follows the pointer), the state of an anchored popup's parts. Web: `usePositioner` and the Positioner style, `useCursorTracking` and its trigger side, the shared `AnchoredPositioner`, `AnchoredArrow` and `AnchoredViewport` parts, `useViewport` and the viewport size, the page scroll lock and the anchored scroll lock, position styling hooks; the page scroll lock of a popup with no anchor (`usePageScrollLock`) `PopupLayoutStore` and its context, `movesToOtherTrigger`, and the Positioner defaults of a kind's row (`PositionPlacement`).                                                                                                                                      |
| `popup`       | 11    | What every popup shares                                                                                                                                                             | Core: `PopupStore` (each kind's store owns one) with its open pipeline (`PopupOpenPipeline`) and the kind's answers it caches over the kind's functions and its row, the record of the current opening it keeps (`PopupOpenRecord`), `PopupView`, the behavior row type (`PopupBehavior`; each popup component holds its own row), `ActiveTrigger` and the trigger map, trigger registration, `PopupTriggerStore`, `PopupPortalStore`, the Close-part count, the handle base, the event emitter, popup rules and types. `PopupView` is the views of the units below it plus what only popup's own parts read. Web: `usePopupRootDeps`, `usePopupRoot`, `usePopupUnmount`, `usePopupTrigger`, `usePopupElement`, the shared `PopupBackdrop` part, popup styling hooks; the dialog context every popup Root reads (`PopupDialogContext`)                                                                                                |
| `list`        | 12    | A list in a popup: its highlight under the keys and the pointer, its trigger's press, and the rules of its selection                                                                | Core: `ListNavigation` (its intents and its lifetime), the trigger press rule (`listPressOpen`), the selection, label and autofill-match rules. Web: how its focus moves (`webListFocus`), the list navigation of the trigger, the popup and each item (`useListNavigation…`), `useListTriggerPress`, `listboxProps`, `useListItem` and `useListHiddenInput`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `filter`      | 13    | A filterable list: query, matching with the locale's collator, visible items, empty, clear; items join before they mount. Above `list`: an item's text falls back to its label rule | Core: `FilterQuery` (the query, its close timing and its reasons), `FilterMatches` (visible items, hidden groups, the highlight they move), `FilterInputModality`, the key-action table (`filterKeyAction`, `isTypingKey`) and the text filter (`createTextFilter`, `localeTextFilter`). Web: `refocusOwner`. Select's filter parts are its first user; Menu's are planned.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

### Unit anatomy

One idea per file, named `<unit>-<idea>`, `.svelte.ts` exactly when it uses runes (§ Folders and
files). A unit's usual files:

- **Core half** (`primitives-core/src/foundation/<unit>/`): `index.ts`, its face, whose first line
  says what the unit is for and which exports only what other folders use; `<unit>-types.ts`, every
  type the unit declares, its private ones included; `<unit>-rules.ts` or `<unit>-<idea>-rules.ts`,
  pure decisions that reach no runes (§ Imports); one file per block, a `…Session` (one gesture's
  plain record) in plain `.ts`.
- **Platform half** (`primitives-<platform>/src/foundation/<unit>/`): `index.ts`; a wiring per block
  a part drives, `use<Block>(store, () => options) → { props, …named }`; files that read the
  platform into facts or carry out effects; `<unit>-markers.ts` (internal names, on the web data
  attributes), `<unit>-attributes.ts` (public styling hooks), `<unit>-context.ts` (a context two
  components read), and the parts the unit ships.

Components keep their own file set (§ Folders and files).

### Blocks and members

The last word of a class name says its kind ([glossary.md](glossary.md#name-endings)):

| Kind        | Name                             | Is                                                                                                                                            |
| ----------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Store       | `…Store`                         | A part's state over time, built by a part (`SwitchStore`, `PositionerStore`); `PopupStore` is the one exception until popups split into units |
| Session     | `…Session`                       | One gesture or press as a plain record, with no reactivity                                                                                    |
| Plain block | A noun for what it holds or does | Everything else (`Controllable`, `Presence`), and a block that turns platform facts into the store's intents (`Dismissal`, `HoverOpening`)    |

A component's `…Handle` is the object a user creates to drive it.

Members are told apart by who calls them and whether they may refuse:

| Kind            | Writes?                                     | Called by                                                                                |
| --------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **intent**      | Yes; may refuse, and then returns `boolean` | A part or a wiring, for a user's change                                                  |
| **command**     | Yes, the block's own state                  | Only the block's owner, or a platform driver. A pushed fact is a command (`measured(…)`) |
| **query**       | Never                                       | Anyone with the block                                                                    |
| **`connect()`** | Starts effects, watches and joins           | The owner, once                                                                          |

Anything handed over (to a part, a driver or a callback) is an arrow field; queries and `connect()`
are methods; a method a handle subclass overrides stays a method. A public member that no other file
uses is `#` private.

### Stores

A store is a part's own runes class in core: the one the part builds and renders its state from.
There is one per component (`SwitchStore`, built by its Root), a `<X><Part>Store` for a part that
holds state its root doesn't, and in a unit, a store for what a shared part holds
(`PopupTriggerStore`, `PositionerStore`). `PopupStore` is the shared object each popup kind owns:
the kind declares `readonly popup` and assigns it in its constructor
(`this.popup = new PopupStore(props, { ...deps, kind, hooks, answers })`). The open pipeline is
`PopupStore`'s (the `PopupOpenPipeline` it owns runs every change through the same steps), and so
are the kind's fixed answers, from the kind's behavior row. The kind passes hooks for its steps of
the pipeline and a plain function for each answer that follows its live state; `PopupStore` caches
each answer that takes no arguments.

- **Five numbered sections, in order:** `// 1. Inputs`, `// 2. Owned objects`, `// 3. State`,
  `// 4. Intents`, `// 5. Lifetime`. `pnpm lint` checks them.
- **Built one way:** `new XStore(props, deps)`. `props` is one function returning everything that
  can change, called inside deriveds and intents, never copied. `deps` is one object with what is
  fixed: each `$bindable` as a `Bound` under the prop's name (`checked: bound(get, set)`), the ports
  of the blocks it needs, ids made once (`defaultPopupId`), the platform services it uses, a fixed
  variant. A store with no props takes `(deps)`; one that needs nothing takes no argument. Every
  other block takes `(props, deps)` too, named `…Props` and `…Deps`; a value class (`SafePolygon`,
  `Timeout`) takes its values in order.
- **The constructor is pure.** It reads no context and starts no effect, so a handle can build a
  store at module scope. `connect()` holds the lifetime work (effects, `watch`es, joins); the part
  that builds the store calls it once, and a store connects what it owns.
- **Intents and commands are the only writers.** An intent takes a user's change; its arguments are
  the value it proposes, the change details, then the facts. One that can be refused returns
  `boolean`, and it refuses a user's change on a control that is not interactive, so a part never
  decides that. A command writes what the owner or a platform driver reports. Both are
  arrow-function fields.
- **Pure decisions** live in `<x>-rules.ts`: plain values in, plain values out. Rule functions keep
  the arguments they have.
- **State comes from core.** A part's public state is `store.state`, a `$derived` named
  `store.<part>State` (`popover.titleState`, `positioner.arrowState`), the `state` of a store the
  part builds (`PopupTriggerStore`), or, when it reads two stores, a store method taking the other
  (`select.popupState(positioner)`) or a rule. The part builds none of it (concepts.md, "A part's
  state"). The web and Lynx render the same object.
- Controlled and uncontrolled values go through `Controllable` with a `Bound`. Nobody hand-writes
  `value`, `defaultValue` and `onValueChange` handling.
- A store owns what it shares with other stores instead of extending it: no store extends another
  (handles keep their one base). Public fields state their type; private state is a `#` field. An
  answer that follows live state is a plain function the owner passes
  (`hoverPopupEnabled: () => !this.disabled`), cached by the object that reads it; no private
  `$derived` whose only reader is that function. Never a `$derived` of a constant.

### Deps

What a block needs comes in its deps: the stores of the blocks it works with, the platform services
it uses, and fact functions.

- **A block names the platform services it uses** (`scheduler`, `focus`), never the whole `Platform`
  and never through a parent. A fact it pulls is a named function returning plain values.
- **A part's store takes its root's store** (`TabsTabStore` takes `TabsListStore`). Where a reader
  needs less than the store, or the store's value generic gets in the way, the provider publishes a
  narrower interface, a `…View` (`AccordionRootView`, `RadioGroupView`), and its context holds that.
- **A lower unit never imports a higher one to read it.** It declares a view of what it reads in its
  own types file, over a shared base where several units read the same thing (`DismissPopupView`
  over `popup-base`'s `PopupBaseView`), and the higher unit satisfies it as it is.
- A provider a part may sit outside has a null object for it (`form-null.ts`).

### Contexts

Defined with `defineContext` in the platform's `<x>-context.ts`, named `<X><Part>Context`; core
never reads one. The root calls `Context.set(…)`, the others `Context.get("<X>.<Part>")`, which
names the part in its error, or `Context.getOr(null)` for an optional parent. A context that has a
value outside any provider (a null field, the `ltr` direction) carries it:
`defineContext(provider, { fallback })`, read with `Context.current()`; no reader writes a default.
A context holds what its readers need: a store, a narrower `…View`, or a plain id (a popup node's).
A context two components read lives in the `foundation/<unit>/` of its idea.

### The ten flows

Everything that moves does so one of ten ways. Each has one pattern, a twin and a check, written in
[concepts.md](concepts.md).

| Flow                 | What moves                            | The one way                                                                                                         |
| -------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **F1 intent**        | A user's change, which may be refused | A handler calls one intent `(value, details, facts)`; the user's `on…Change` runs first and may `cancel()`          |
| **F2 fact**          | What the platform saw                 | Pulled with the call or from a named fact function; pushed as a command when it arrives later                       |
| **F3 effect**        | Core asks the platform to act         | A `Platform` service, or an emitted event a platform driver handles; a late completion comes back by F2             |
| **F4 membership**    | A child joins its parent              | The child's `connect()` calls `join()` through the parent's view with its identity and facts, and keeps the release |
| **F5 reaction**      | A store follows a changing input      | A `watch` in the reacting store's `connect()`, which changes state only through the store's own intents             |
| **F6 notification**  | One tells many                        | An `Emitter` the sender owns; `on` returns the removal                                                              |
| **F7 transition**    | Mounting and exiting                  | `Presence` holds the status; a platform driver reports completion                                                   |
| **F8 frame**         | Per-move gesture math                 | Pure functions over a Session, run where the input arrives; only the end is an intent                               |
| **F9 move**          | An input becomes a move               | A platform's key map gives a move from the `move` unit; stores never see key names                                  |
| **F10 announcement** | Screen readers are told something     | Core asks the platform's announcer                                                                                  |

**Threads.** Each flow runs where its input arrives. On Lynx, core and Svelte run on the background
thread and F8 runs on the main thread; only plain values cross between them. Core's modules also
load on the main thread to draw the first frame, but no effect or `connect()` runs there, so a
store's constructor and Lynx's `Platform` must build there, as on a server.

### The Platform contract

`foundation/kernel/kernel-platform.ts` in core. It is everything core gets from where it runs:

| Service     | Gives                                                                                                                                                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scheduler` | `timeout`, `frame`, `microtask`, `now`. Core takes time from nothing else                                                                                                                                                         |
| `order`     | `compare(a, b)`: reading order of two element handles                                                                                                                                                                             |
| `tree`      | `contains(ancestor, node)`: whether one element handle is inside another, crossing what the platform nests (shadow roots on the web). Core decides where an input landed (a popup, its anchor, a trigger, a nested popup) from it |
| `focus`     | `focus(target, options)`, and `record`: where focus is, which the platform writes as it moves (the focused element, whether it shows as keyboard focus, whether the app has focus, `within(container)`)                           |
| `locale`    | Number formatters and collators                                                                                                                                                                                                   |
| `form`      | What a form submission needs                                                                                                                                                                                                      |
| `events`    | `none()`: the event a change carries when nothing native caused it (a handle call, an unmount); a handle's inert platform gives `undefined`                                                                                       |

Planned: `scroll`, with the `scroll` unit, and `announce`, for F10.

- It is synchronous, and facts travel with the calls that need them. A scheduler never runs a
  callback before the call that scheduled it returns. `scheduler.frame` never means "after layout":
  that is a pushed fact.
- It only grows: a new optional member, a new optional trailing parameter or a wider return type.
  Any other change needs the maintainer's word.
- **Every platform can do it:** it is a service. **Some platforms can't:** it is an input of the
  store that needs it, absent where the platform lacks it (haptics, pointer lock, offered
  accessibility actions). A `Platform` member never means "skip". Partial support inside a service
  is a synchronous `supports(kind)` member or a wider return type, never a throw or a promise.
- Where the tree and the screen differ, a platform's `order` says which it returns. Inside a
  recycling list the data gives the order.
- A handle's detached store runs on `inertPlatform`, which does nothing; it is also the tests'
  default. A detached trigger's own blocks take the page's platform, so a delayed focus open started
  before a Root attaches opens that Root.

**Platform halves.** Each core unit's types file lists what a platform supplies: that list, not the
web's exports, is the reference. Each platform's `foundation/<unit>/` exports the same names for
what it implements and lists what it leaves out, with a reason. Platform-only extras are exported
only from that platform's unit. A platform that presents natively (a popover shown as a sheet)
reports what it chose as a fact. Each platform's entry is `satisfies Platform`.

### Parts

A part is one `.svelte` file: a `<!-- @component -->` doc comment, a script with numbered sections,
then one `<Part>` (or, for a part built on a shared part, that component as its only node).

| Section                   | Holds                                                                                           | Never holds                   |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------- |
| `// 1. Props`             | `$props()` with `$bindable` props, `ref = $bindable(null)`, `...rest`; `$props.id()`            | Logic                         |
| `// 2. Store and context` | `Context.get()`, or `new XStore(…)`, `store.connect()`, `Context.set(store)`                    | Effects                       |
| `// 3. Shared behaviours` | `use…` calls and the one-line values they take or give (`bound(…)`, `$derived(trigger.store)`)  | A behavior `if`               |
| `// 4. Own wiring`        | Handlers, the part's own attachments, one merged `own` props object, functions the root exports | A decision about what happens |

- A section with nothing in it is left out; the others keep their numbers. `pnpm lint` checks the
  names and the order.
- **`Part`** renders the element: `tag`, `state`, `attrs`, `bind:ref`, `user`, `after`, `body`, and
  the part's own props. One merge order: state hooks, own props, `bind:ref`, the user's props,
  `after`. The user's `class` goes in front of the part's, the user's `style` after it. Without
  `attrs`, each state field renders as `data-<field>`; `attrs` takes the component's `…StateMapping`
  where that isn't enough.
- **Handlers** are `const`s typed with Svelte's handler types
  (`const onclick: MouseEventHandler<HTMLElement> = …`), and a handler calls one intent. A platform
  guard stays in the handler: a prevented event, a mouse button other than the main one, IME
  composition, a virtual click. Own props that handle the same events as a wiring's are merged once,
  in a stated order: `const own = $derived(mergePropsN([{ onclick }, trigger.props]))`.
- Markup beside the part's element (a hidden input, focus guards) is a plain element with one
  spread, never a component: a component beside a node adds a hydration marker to the server HTML.
- Both platforms use the same Svelte features: an attachment for an element, `on` from
  `svelte/events` for a listener (except where § Wiring keeps a native one), `bind:` only for what
  the user binds.
- **No element `bind:value` or `bind:checked`, on the web too.** A change callback needs the event
  and its details, and a refused change must revert at once, where Svelte's binding reverts after a
  `tick()`. So the control wiring
  (`primitives-web/src/foundation/form/form-value-control.svelte.ts`, `form-checked-control.ts`)
  does what the binding would: it reverts a refused change and follows a form reset, and a part
  writes `value` only into the server HTML, so text typed before hydration stays.
- **Server-only exceptions, web only:** `{@html}` for a script that runs before hydration
  (`tabs-indicator.svelte`, `slider-thumb.svelte`) and `<svelte:head>` for a style the server sends
  until the browser places its own (`scroll-area-root.svelte`). Lynx has no server and neither
  feature; nothing else uses them.
- No DOM while a part initialises. Parts render on the server.

### Wiring

A wiring function is what a part calls in section 3. It translates events into intents and applies
store state; it decides nothing.

- **Two forms.** The direct form, `useX(view, () => options, fixed?)`, or `useX(view)` without
  options: the first parameter is the store, or its narrower `…View`, that the wiring drives. The
  options form, `useX(() => ({ popup, … }), fixed?)`, for a trigger-side wiring whose popup can
  change while the trigger is mounted, because a handle gives it another store: `useHoverTrigger`,
  `useDismissTrigger`, `useOpenMethod`, `useTriggerFocusGuards` and core's `useTriggerRegistration`.
  `fixed` is read once: ids and the part's public name.
- **Options** are read inside deriveds and handlers, never destructured at init. A value the wiring
  writes back (`bind:inputRef`) is a `Bound` the part makes once.
- **It returns `{ props, …named }`:** `props` for the part's element, one named props object per
  element beside it (`hidden`, `guardBefore`), and read-only values the part needs (`popup`,
  `guarded`). Its attachment rides inside the props, under a key made once when the wiring is
  called, so one spread applies everything.
- **Props types:** `Props` for what reaches `Part`; Svelte's element attribute types
  (`HTMLAttributes<…>`) for props spread on a plain element. `Props` doesn't spread on a typed
  element without a cast, because of its symbol attachment slot.
- **`after`** is a function for `Part`'s `after`, for handlers that must wrap the ones merged before
  them (button semantics, a field's validation props).
- It starts its own effects when it is called. Its result has no `connect()`. `attach…` returns one
  attachment for a part's own work on its element.
- **Listeners outside the element** use `on` from `svelte/events`, inside an effect or an
  attachment, except where it is unsafe: pointer, touch and wheel listeners that must be live at
  once (`on` adds them a microtask late), and non-capture listeners on elements a portal renders
  outside the app root (they stop Svelte's delegated handlers there and above). Those stay native
  `addEventListener`, each with a comment saying why.
- A popup's inner wirings take the one `PopupView`.

### Folders and files

Each package's `src/` has two folders, `components/<name>/` for one component's code and
`foundation/<unit>/` for code several components share, and the package entry `index.ts`. What
nearly everything uses is the unit `kernel`. `pnpm lint` checks every rule here
(`scripts/primitives-layout.ts`).

- **Flat.** No folder inside a component or a unit.
- **Every file starts with its folder's name,** `<folder>-<idea>`, in kebab-case, Svelte components
  too: `foundation/form/form-validity.ts`, `components/switch/switch-root.svelte`. The one exception
  is `index.ts`, the folder's face, whose first line says what the folder is for.
- **`.svelte.ts` exactly when the file uses runes.**
- **One idea per file, named as a noun.** State, decisions and helpers of one idea stay together. No
  `utils`, `helpers`, `common` or `shared` files or folders.
- **The file and its main export name the same idea,** so a symbol leads to its file and a file to
  its symbol: `useHoverTrigger` lives in `hover-trigger.svelte.ts`, `class SafePolygon` in
  `hover-safe-polygon.ts`. Every exported `use…` and `attach…` function and every class contains its
  file's idea words; `wiring` is not a file word. The few exceptions are listed, with their reasons,
  in the check.
- **When code gets its own file:** a class (one per file), a component (always), pure decisions
  (`<x>-rules.ts` from the start), a wiring once a second part needs it (`<x>-<thing>.svelte.ts`, or
  a unit once a second component does), and any other function once a second file needs it. Moving
  is part of the change that needs it. Code nobody uses yet moves in with its first user, unless
  that user is the next component to move in.
- **Types:** every type a folder declares, private ones included, goes in `<folder>-types.ts`; no
  other `.ts` file declares one (a component's `-parts.ts` namespace aside). Null objects go in
  `<folder>-null.ts`, styling hooks in `<folder>-attributes.ts`.
- **File endings:** a role file ends in its role (`-store`, `-types`, `-rules`, `-context`,
  `-attributes`, `-parts`, `-handle`, `-session`, `-markers`, `-null`); a block's file ends in its
  idea, and its class names the same idea (`hover-opening.ts`, `HoverOpening`). A `…Store` lives in
  a `-store` file. `pnpm lint` checks all three.

A component's file set. `primitives-lynx` uses the web's names.

```
primitives-core/src/components/switch/
  switch-store.svelte.ts   the store
  switch-types.ts          state, change reasons and details, generic over the platform
  index.ts                 what the platforms import
primitives-web/src/components/switch/
  switch-root.svelte       one file per public part: <x>-<part>.svelte
  switch-thumb.svelte
  switch-attributes.ts     styling hooks: the data attributes, and the state mapping
  switch-context.ts        the component's contexts, typed for the platform
  switch-types.ts          public types: props, and core's types at the platform's types
  switch-parts.ts          the namespace: Root, Thumb
  index.ts                 the namespace, the types, the attribute constants
```

Added only when needed: `<x>-rules.ts`, `<x>-<part>-store.svelte.ts` and `<x>-handle.ts` in core;
`<x>-<thing>.svelte.ts`, `<x>-<part>-<piece>.ts` and `<x>-<part>-rules.ts` on a platform.

### The package standard

Every primitives package (core and one per platform) has the same shape, so a reader who knows one
knows them all. `pnpm lint` checks each rule marked MUST (`scripts/primitives-packages.ts`); a
platform's own need is an exemption listed there with its reason.

- **Files (MUST):** at the root `AGENTS.md`, `README.md` (what the package is, that it is private,
  how to test it), `LICENSE`, `NOTICE.txt`, `.gitignore`, `.oxlintrc.jsonc`, `package.json`,
  `tsconfig.json` and `vitest.config.ts`, the one name for the test config. `src/` holds `index.ts`,
  `components/` and `foundation/`; `tests/` holds `components/`, `foundation/` and `kit/`, with
  setup files as `tests/setup-<what>.ts` (SHOULD). A package with no component yet leaves out both
  `components/` folders, by exemption. Core and Lynx keep `tsconfig.tests.json`: their `src/`
  compiles without the DOM, their tests don't. A Lynx package adds `svelte.config.js` (Lynx's Svelte
  config, for `svelte-check` and `svelte-package`) (MAY).
- **Manifest (MUST):** the same fields in every package: `name` (`@sohedra/<folder>`), `version`,
  `private: true` until the package is released, `description`, `keywords`, `homepage`, `bugs`,
  `license`, `repository`, `files`, `type`, `sideEffects`, `exports`, `publishConfig`, `scripts`,
  `dependencies`, `devDependencies`, `peerDependencies` and `sohedra.runsOn`. Another field is an
  exemption (the web's `imports`, the terminal's `engines`).
- **Scripts (MUST):** `dev`, `build`, `prepack`, `check`, `test` and `test:async`, the first three
  the same command everywhere. A platform adds a script only for a mode it has (the web's
  `test:webkit` and `test:webkit:async`).
- **Exports (MUST):** `.` and `./<component>` for each component; core also exports its units
  (`./foundation/<unit>`), which only the platform packages import. `publishConfig.exports` has the
  same subpaths. Each subpath's conditions are `types`, `svelte` and `default`, in that order; a
  package Lynx runs adds `worker` before `svelte` for an entry whose code differs on Lynx's main
  thread.
- **Svelte (MUST):** a peer range that core's range holds, so an app satisfies every package at
  once. A Lynx package pins a minor (`~5.59.0`).
- **Registered (MUST):** each platform package is a platform in `scripts/platforms.ts`;
  `scripts/expert-scope.ts` gives core's files to both experts, a Lynx package's to the Lynx expert
  and the others' to the Svelte expert; Renovate's Svelte hold for the primitives
  (`.github/renovate.json`) lists every package.
- **Component matrix (MUST):** the table in [§ Components](#components) is made from the folders by
  `node scripts/primitives-packages.ts --write`; lint fails when it is stale.

### The mirror rule

Core decides; each platform renders and measures. Where a platform has to answer core, the seam is
core's, and every platform fills it under the same name, so a reader who knows one platform's folder
knows the others'. `pnpm lint` checks the mirrored folders and the measure role
(`scripts/primitives-mirror.ts`); review checks the rest.

- **Seams (MUST):** an interface a platform implements lives in core's `<unit>-types.ts`, added only
  when core needs that platform's answer (`PositionMeasure`).
- **Roles (MUST):** a platform fills a role under the role's name, and has no file for a role it
  doesn't need:
  - `<unit>-measure.ts` implements core's `<Unit>Measure` and reads the platform into facts (lint: a
    file implementing a core measure under another name fails);
  - `<unit>-watch.ts` makes core run again when those facts change, beside its measure: a
    subscription (the web's `watchPosition`) or a reactive read (Lynx's `positionFacts`);
  - `<unit>-<block>.svelte.ts` is the wiring, `use<Block>(store, …)` (SHOULD);
  - `<unit>-<part>.svelte` is a part.
- **Mirrored folders (MUST, lint):** a folder two platforms have holds the same file names, its
  `index.ts` and `-types.ts` aside. A file only one platform needs is listed in the check with its
  reason; a reason starting `todo:` is a mismatch still to fix, and the list only shrinks.
- **Public parts (MUST):** the parts and their props are the same on every platform; internals are
  free. A part that renders an element passes its state to `children` as `{ state }` on every
  platform (a root without one passes what the web's does), which is how a platform without styling
  attributes (the terminal) shows it.
- **Tests (SHOULD):** behavior is tested in core; a platform tests its wiring and what only it has.

### Imports

- **Order:** Svelte, other packages, core, then this package's `foundation/`, then the component's
  own files. Types with `import type`, or `type` inline in a mixed import.
- Specifiers name the file with `.js`. Inside a package imports are relative; across packages they
  use the package name. Web tests import the web source through `#lib`.
- **Through the face:** a component reads a unit, and a platform reads core, only through an
  `index.js`. A unit imports its own files by name, a lower unit through its `index.js`, and no
  component. The kernel imports nothing else of its package. The packages' lint configs hold this.
- **A rules file reaches no runes** (MUST), because Lynx's main thread loads it: it imports another
  unit's pure files by name, never an `index.js` that may hold runes, and nothing of Svelte. The
  layout check follows its imports and fails on any that reaches runes.
- **Imports point down:** components → foundation; a platform → core; never back.
- **A component imports another only from a written list:** one built on another (AlertDialog and
  Drawer on Dialog; ContextMenu and Menubar on Menu, and Menu on them; Autocomplete on Combobox;
  Accordion on Collapsible; Input on Field; PasswordField on Field and Input), a control and its
  group or container (Checkbox, Radio and Toggle with their groups; Menu, Popover, Select and
  ToggleGroup in a Toolbar), and Separator as it is. An idea two components share that isn't on the
  list moves to a unit.

### The public API

- A value a user can control has three props: `bind:<x>`, `default<X>` and
  `on<X>Change(value, eventDetails)`. The details carry `reason`, `event`, `trigger`, `cancel()`,
  `allowPropagation()`, `isCanceled` and `isPropagationAllowed`; the callback runs before the value
  is written, and `cancel()` stops the write.
- `render` is a snippet that receives `{ props, state }` and spreads `props` on one element;
  `children` receives the state; `ref` is `$bindable`.
- Calls from outside are functions the root exports (`close()`, `unmount()`), reached with
  `bind:this`, and a handle (`Popover.createHandle()`) for detached triggers. A handle's store sits
  behind symbol keys, off its public type.
- Each component is a namespace (`Switch.Root`, `Switch.Root.Props`), and its types are also
  exported flat (`SwitchRootProps`). Exports are explicit, with no wildcard: web and Lynx export one
  subpath per component and a root entry; core adds one `./foundation/<unit>` subpath per unit for
  the platforms.
- Not public: stores, contexts, wiring, rules, and a handle's store.
- An improvement over the behavior users expect is fine when it is clearly better and cheap; it is
  written down as behavior. While there are no users, a public change needs the maintainer's word,
  with no deprecation period.
- Modules have no side effects (`sideEffects: false`): no listener, registration or DOM read at the
  top level. Page-wide facts at module level are the narrow exception, each with a comment saying
  why, and none is written while a component renders on the server.

### Rendering contract

- **Accessibility.** Role and state attributes are written on the `<Part>` tag from store state.
  Attributes that link elements (`aria-labelledby`, `aria-controls`) come from the wiring that owns
  the link, and after the first effects name an id only while its element is in the document.
- **Claimed ids.** A part whose id another element names (a Title, Label, Description, Legend or
  Error) claims it on its owner's `ClaimedValue`, which reserves a default id from the owner's own.
  It claims the id its element renders with, read in the browser (`attachRenderedId`): a `render`
  snippet may set its own id, or none. On the server and in the client's first render, which match,
  the owner names what it assumes: a part that renders inside the named element (a Legend, a Title,
  a Description) is assumed there; a Label once it has rendered, so a fallback name (a legend, a
  native label) still applies without one; an Error while it shows, by the field's state when it
  renders after its control. The owner's first effects end the assumptions: from then on only claims
  count, so no attribute names a missing element. A part given its own `id` after its owner rendered
  is named from hydration on. Ids come from `$props.id()` through `sohedraId(uid, suffix)`; a part
  renders `partId(id, generated)`, so an `id` prop that is `undefined` or `null` keeps the generated
  id. Core moves focus only through `platform.focus`. On Lynx, a part sets every stable
  `accessibility-*` attribute that describes it, also where an engine drops it today.
- **Styling hooks.** The web exports `<X><Part>DataAttributes` (`data-<state>`) and
  `<X><Part>CssVariables`, each entry with a doc comment, and maps state to them with a
  `…StateMapping` in `<x>-attributes.ts`. Every `data-…` and `--…` name is spelled once, in its
  component's or unit's constant (an internal marker in `<unit>-markers.ts` or a `…_ATTRIBUTE`
  constant); `pnpm lint` checks it. Lynx exports `<X><Part>Classes`, one `ui-<state>` class per web
  attribute. `<x>-attributes.ts` holds styling hooks only, never ARIA. A value that changes every
  frame is a CSS variable on the web and a main-thread value on Lynx, never store state.
- **Server rendering.** Effects and attachments don't run on the server, so code that needs an
  element lives in one. Ids match between server and browser, and so do claimed ids' links. Before
  hydration, only a Positioner's position and focus guards may differ.
- **Events.** `mergeProps` chains handlers of one event, rightmost first, so `after` runs first,
  then the user's handler, then the part's own: a user calls `event.preventSohedraHandler()` to skip
  ours. A component stops an event's propagation only where its behavior needs it. Core never makes
  an event: the platform passes its own with the details (`{ event, trigger }`).

### Components

- **Public API: Base UI's,** always: parts, props, state, styling hooks. Base UI's public functions
  (`useFilter`, `createHandle`) keep their names; a `use…` follows our meaning, called once while a
  part initializes. Components Base UI lacks come from UI SDK (vercel-labs/ui), written in Base UI's
  style; where both have one, Base UI is the source.
- **Built from units.** A component's stores take ports of units and of each other, its parts read
  ports through contexts, and it adds no new flow.
- **A component on some platforms only** (pull to refresh on Lynx) takes its API from Base UI, then
  UI SDK, then the platform's own element, in that order, and is discussed first. It lists its
  platforms, and each leave-out has a reason. It keeps its decisions in core and wraps the
  platform's element where there is one. A component whose core would be an engine an established
  library provides (rich text, code editors, charts) belongs to the registry.

**The page** is the only code that sees every component instance, through opt-in entries, so an app
that imports none of them pays nothing: `agent` (the bridge) and `observe` (changes as they happen),
later `history`, `overlays` opened from code, and app-wide `shortcuts`. A kernel hook hears each
instance made, destroyed or changed, and stays empty unless a page entry is imported. A Store offers
an **agent description**, a port with an inert default: its actions (intent names), its items, what
opening it reveals, and what is secret.

**The agent layer** (planned, after the Tabs pilot) adds no flow, face or service. An agent's action
is an F1 intent with source `"agent"`, so disabled controls refuse it and `on…Change` with
`cancel()` is the app's veto. The bridge (`snapshot`, `query`, `act`, `subscribe`) is platform-free,
in core's page layer. A platform supplies reading accessible names and text, the permission marks
(on the web `data-agent-confirm`, `data-agent-secret`, `data-agent-hidden`) and the transport
(WebMCP on the web). `source` on change details (`"agent"`, `"pointer"`, `"keyboard"`) becomes
public when the agent layer ships; it carries only what is known for sure, and is not a security
boundary. It follows the convention UI SDK and Bits UI share (tool names and shapes,
`registerTools`, the `data-agent-*` marks), so one page can merge their bridges with ours.

Which package has which component, made from the folders:

<!-- component-matrix:start (node scripts/primitives-packages.ts --write) -->

| Component          | `core` | `web` | `lynx` | `opentui` |
| ------------------ | ------ | ----- | ------ | --------- |
| accordion          | yes    | yes   |        |           |
| alert-dialog       | yes    | yes   |        |           |
| autocomplete       |        | yes   |        |           |
| avatar             | yes    | yes   |        |           |
| button             | yes    | yes   |        |           |
| checkbox           | yes    | yes   |        |           |
| checkbox-group     | yes    | yes   |        |           |
| collapsible        | yes    | yes   |        |           |
| combobox           | yes    | yes   |        |           |
| context-menu       | yes    | yes   |        |           |
| csp-provider       |        | yes   |        |           |
| dialog             | yes    | yes   |        |           |
| direction-provider |        | yes   | yes    |           |
| drawer             | yes    | yes   |        |           |
| field              | yes    | yes   |        |           |
| fieldset           | yes    | yes   |        |           |
| form               | yes    | yes   |        |           |
| input              |        | yes   |        |           |
| menu               | yes    | yes   |        |           |
| menubar            | yes    | yes   |        |           |
| meter              | yes    | yes   |        |           |
| navigation-menu    | yes    | yes   |        |           |
| number-field       | yes    | yes   |        |           |
| otp-field          | yes    | yes   |        |           |
| password-field     | yes    | yes   |        |           |
| popover            | yes    | yes   | yes    | yes       |
| preview-card       | yes    | yes   |        |           |
| progress           | yes    | yes   |        |           |
| radio              | yes    | yes   |        |           |
| radio-group        | yes    | yes   |        |           |
| scroll-area        | yes    | yes   |        |           |
| select             | yes    | yes   |        |           |
| separator          | yes    | yes   |        |           |
| slider             | yes    | yes   |        |           |
| switch             | yes    | yes   |        |           |
| tabs               | yes    | yes   |        | yes       |
| toast              | yes    | yes   |        |           |
| toggle             | yes    | yes   |        |           |
| toggle-group       | yes    | yes   |        |           |
| toolbar            | yes    | yes   |        |           |
| tooltip            | yes    | yes   |        |           |

<!-- component-matrix:end -->

### Exceptions

An exception is legitimate only when it is **named** next to the rule it bends, **justified** by a
platform limit or Base UI's behavior, **known to the checks** (in the check's list, with its
reason), and **rare**. One that recurs is a missing unit or flow, and the model changes instead. The
true exceptions today:

- Toast waits on its own exit: its trigger is list data, not a `Presence`.
- `Collapsible.Trigger`'s `disabled` replaces its root's.
- The web's server-only `{@html}` and `<svelte:head>` (§ Parts).
- `Toolbar.Link` has no store.
- Shared-element transitions and context-menu previews the OS owns.

### Lining up with Base UI

Each unit lines up with Base UI's shared module (`master`), so a port maps one upstream module to
one unit. When upstream extracts a new shared module, the matching unit is added or reshaped in the
same port.

| Unit                      | Base UI module                                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kernel`                  | `internals/` (`createBaseUIEventDetails`, `TimeoutManager`, `getStateAttributesProps`), `utils/`                                                               |
| `presence`                | `useTransitionStatus`, `useAnimationsFinished`, `useOpenChangeComplete`, `utils/getFiniteAnimations`                                                           |
| `number`                  | `utils/formatRangeValue`, `utils/useFormatLocale`                                                                                                              |
| `press`                   | `internals/usePressAndHold.ts`, `internals/use-button/useButton.ts`                                                                                            |
| `scroll`                  | `utils/scrollEdges`, `utils/scrollable`                                                                                                                        |
| `collection`, `composite` | `internals/composite` (`CompositeList`, `CompositeRoot`), `internals/useItemRegistry.ts`                                                                       |
| `selection`               | `internals/itemEquality.ts`, `resolveValueLabel.tsx`, `serializeValue.ts`                                                                                      |
| `form`                    | `internals/field-*`, `labelable-provider`, `form-context`                                                                                                      |
| `dismiss`                 | `utils/popups/interactions/useDismiss.ts`                                                                                                                      |
| `hover`                   | `utils/popups/interactions/useHover{Trigger,Popup}Interaction.ts`, `safePolygon.ts`, `delay-group/`                                                            |
| `focus-scope`             | `utils/popups/focus/FloatingFocusManager.tsx`, `FocusGuard.tsx`, `markOthers.ts`                                                                               |
| `focus-open`              | `utils/popups/interactions/useFocus.ts`, `useOpenInteractionType.ts`                                                                                           |
| `position`                | `utils/popups/positioning/useFloating.ts`, `usePositioner.tsx`, `interactions/useClientPoint.ts`                                                               |
| `popup-base`              | `utils/popups/types.ts` (`PopupInteractionStore`), `utils/popups/tree/`                                                                                        |
| `popup`                   | `utils/popups` (`BasePopupHandle`, the null store)                                                                                                             |
| `list`                    | `utils/popups/interactions/useListNavigation.ts`, `useTypeahead.ts`, `gridNavigation.ts`                                                                       |
| `filter`                  | `filter-dropdown/`, `internals/filter.ts`                                                                                                                      |
| `move`, `text`            | No single module: `move` holds the arrows, the ends and a page that composite and Slider read; the other keys live in each component, text entry in each input |

### The registry

Sohedra UI, the copy-paste registry, styles the primitives. The primitives set no slot marker. A web
registry component sets `data-slot="<component>-<part>"` on each part it renders; a Lynx one adds
the class `slot-<component>-<part>` beside the user's, since Lynx's style engine parses attribute
selectors but never matches them. The registry also owns loading states
(`<svelte:boundary pending>`); the primitives ship none.
