# Primitives architecture

Headless, unstyled, accessible components. `primitives-core` decides; `primitives-web`,
`primitives-lynx` and `primitives-opentui` render. Read this before you add a component, a unit or a
block; read [§ Rules](#rules) before you write code that does a job listed there. Words are defined
in [GLOSSARY.md](GLOSSARY.md). This page describes the code as it is: a place that doesn't follow a
rule yet is an exemption with a reason or `todo:`, in its package's `exemptions.json` (or in the
check, for a file name every package shares), and the list only shrinks.

## The library in one page

- **Core decides, a platform renders.** `primitives-core` holds state and every decision and knows
  no platform. A platform package renders the components' parts: they report what they see as plain
  facts and carry out what core decides.
- **The platform** is one object, `Platform`, with synchronous services: `scheduler`, `order`,
  `tree`, `focus`, `locale`, `form`, `events`. A block names the services it uses.
- **Units** are the shared behaviors, one folder each under `foundation/`, the same name in core and
  on each platform. A unit imports only units in lower layers.
- **Components** are one folder each under `components/`, built from units. A component imports
  another only where it is built on it or sits in it (a written list).
- **A store** is a runes class in core that holds state: `new XStore(props, deps)`, five numbered
  sections, changed only by its intents and commands. A part builds its component's store and
  renders from it. A popup component owns a `PopupStore`, set up by its own behavior row.
- **Contexts** hand a part what it sits in. **Rules** files hold pure decisions. **Ten flows** say
  how anything moves, each one way.
- **Exceptions** are named next to their rule, justified by something outside our control, known to
  the checks, and rare. One that recurs is a missing unit or flow.
- **Checks.** Every rule has a script that fails when code breaks it, or says "review only".

## Principles

1. **One explanation.** Structure exists to keep the page above true everywhere. A change that makes
   it longer or less true is the wrong change.
2. **Split by platform, not by framework.** Other UI libraries are references for behavior and for
   state on one platform. Platform-split systems (Flutter's federated plugins, Kotlin Multiplatform,
   .NET MAUI) are the references for platform halves.
3. **The upstream library decides behavior.** Where it has a shared internal module, a unit lines up
   with it, so a port maps one upstream module to one unit
   ([§ Lining up with upstream](#lining-up-with-upstream)).
4. **Narrow.** A block reaches only what its deps give it, and a platform service by name.
5. **One direction.** A unit imports nothing above its layer, types included.
6. **One way per flow.** Flows may differ from one another; one flow never works two ways.
7. **The platform decides what it owns.** Where a platform already recognizes something (a long
   press, gesture ownership, a native presentation), it reports the result as a fact, and core
   doesn't decide it again.
8. **No silent exceptions,** and **rules land with checks.**

**Rule strength.** A rule is a **MUST**, a **SHOULD** or a **MAY**. A MUST bends only for something
outside our control (a platform limit, the upstream library's behavior), named in its check's list.
A SHOULD is the default: code may depart from it when that buys something real, with the reason in
the check's list or the code. A MAY is allowed, not required. A number in a rule is a signal to
look, not a limit. The MUSTs: core names no DOM type and no platform; a rules file reaches no runes;
the public API is the upstream library's; `.svelte.ts` exactly when a file uses runes. Every other
rule is a SHOULD unless it says otherwise.

**Scope.** Primitives are components and the units under them. Routing belongs to the router; URLs,
sharing and media capture to the registry or the app.

## Layers of code

| Layer      | Where                                                     | Decides                                                                                                      | May import                                                                   |
| ---------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| Core       | `primitives-core`                                         | State, rules, every decision                                                                                 | `svelte`, `esm-env`, `@floating-ui/core`                                     |
| Platform   | `primitives-web`, `primitives-lynx`, `primitives-opentui` | Nothing: wires facts in and effects out                                                                      | Core and its platform's binding                                              |
| Components | Each platform package's `components/`                     | Nothing: the public parts                                                                                    | Their core component, their platform's units, core units for types and rules |
| Page       | `page/` in core and on each platform, as opt-in entries   | Page-wide behavior: the agent bridge, observing changes; later history, overlays opened from code, shortcuts | Components, through their agent descriptions                                 |
| Registry   | Sohedra UI                                                | Nothing: styles and composes                                                                                 | The platform packages                                                        |

- **Core is internal.** It is published only because the platform packages depend on it; the
  platform packages are the public API.
- Core names no element, no DOM type and no web global, and targets ES2019 (`lib: ["ES2019"]`, no
  DOM library). Its lint config refuses the globals by name.
- A platform tells core what it saw as plain facts (`"mouse"`, a size, an element handle, "the press
  began here"), and core decides what that means. How a platform learns a fact stays in it.
- A finding on one platform changes core only if the change is right for the others too. An addition
  to core is fine when it takes nothing away from another platform.
- Components move in on the web and in core first; the other platforms follow, with the web as their
  reference: a part has every part and prop of its web twin that the platform allows, and says in
  its doc comment why it leaves one out.

## Units

A **unit** is a folder under `foundation/`, the same name in core and on each platform. Folders stay
flat: the layers are in the unit map, not in paths. A unit imports only units in lower layers, types
included. A unit exists on a platform when it has code there; a platform-only unit takes the layer
just below what uses it. A **planned** unit is added with its first user; until then its row says
what it will take over. Units named for later components (`drag`, `date`, `files`, `editor`,
`color`, a tree collection) get their rows when those components arrive.

### Unit map

Every `foundation/<unit>/` folder. A new unit, or a file that fits no unit's line, adds or changes
its row in the same change.

| Unit          | Layer | For                                                                                                             | Holds (core / web)                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ----- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kernel`      | 0     | What every store and every part uses                                                                            | Core: contexts, ids, logging, change details and reasons, `Bound`, `Controllable`, `ClaimedValue`, `RegisteredViews`, `CommittedValue`, `watch`, `Timeout`, the Platform contract and the facts a platform passes in. Web: the web platform, `Part`, props merging, attachment props, refs, state attributes, server-safe props, event facts, DOM queries, tabbability, the focus queue, the text direction (`useDirection`), the Content Security Policy settings, claimed ids |
| `focus`       | 9     | A popup's focus                                                                                                 | Core: the trigger focus guards, `FocusOpening`. Web: the focus manager, the open method, `useFocusOpen`, the guards, focus history, marking outside elements. Each popup unit reads a popup through its own view over `PopupBaseView` (`FocusPopupView`)                                                                                                                                                                                                                        |
| `move`        | 1     | F9: what an input means along a place: an arrow, the first or last item, a page, with modifiers                 | Core: the moves (`MoveInput`) and where one steps along an orientation (`getMoveStep`). Each platform: its key map (`readMove`). Spatial only: Enter, Space, Escape and Tab stay with their units. Converting: takes over the key names in core's collection and list rules and in OTPField, NavigationMenu and NumberField.                                                                                                                                                    |
| `press`       | 1     | F9: which keys press a button and when; a press held on a button that repeats its step                          | Core: the press keys (`PressKey`) and when one presses (`pressesOnKey`), `HeldKey`, `PressAndHold` (a press steps at once, then repeats until released; a touch waits to tell a hold from a scroll). Each platform: its key map (`readPressKey`). Web: `usePressAndHold`                                                                                                                                                                                                        |
| `number`      | 1     | Core only (no platform code yet): numbers formatted, parsed and placed in a range                               | `formatNumber` and `parseNumber` through the platform's locale service with the symbols a locale renders, `clamp`, `valueToPercent` and `percentInRange`, and the step rules (`toValidatedNumber`: snapped to a step grid, clamped, cleaned of floating-point noise; `roundValueToStep` and `getDecimalPrecision` for a value placed on the grid)                                                                                                                               |
| `presence`    | 1     | Whether a part is mounted and where its transition is                                                           | Core: `Presence`. Web: waiting for animations, the exit attachment, the transition-status hooks                                                                                                                                                                                                                                                                                                                                                                                 |
| `scroll`      | 1     | Scroll facts (position, edges, settled, a recycling list's visible range) and effects, with a pushed completion | Planned, from ScrollArea's math, `composite`'s scrolling into view and `gesture`'s scroll edges. Adds a `scroll` service to `Platform`.                                                                                                                                                                                                                                                                                                                                         |
| `text`        | 1     | A text value under edit: caret and selection range, paste, IME composing, inline completion                     | Planned, from `NumberFieldTextEntry` and `OTPFieldTextEntry`; then Input, PasswordField, Combobox, Autocomplete and filter inputs.                                                                                                                                                                                                                                                                                                                                              |
| `button`      | 2     | Web only (button semantics are DOM keyboard and focus work): pressable parts                                    | `useButton`, `InCompositeContext` (whether a part sits in a composite widget, set by every composite root)                                                                                                                                                                                                                                                                                                                                                                      |
| `gesture`     | 2     | Swiping a popup away: the per-move math, the release, the scroll edges a swipe starts from                      | Core: the swipe and its session (plain records and pure functions run on every move), the release velocity, the scroll edges, `SwipeDismissal` (whether a swipe runs and its direction), `FrameChannel` (a value that changes every frame, outside `$state`). Web: an element's current transform, the scrollable elements a swipe starts in or leaves alone, the marker that keeps a press from swiping                                                                        |
| `indicator`   | 2     | An indicator that animates out before it unmounts                                                               | Core: `IndicatorStore`. Web: the shared `Indicator` part                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `collection`  | 3     | A component's items in document order, and typing to jump to one                                                | Core: `OrderedItems` (the items' order, their facts, index guesses before they register), `CollectionItem` (one item's place), the step rules over the items, `Typeahead`. Web: an item element's registration, what the web knows of an item and the active item's marker, watching the items' order, the typeahead handlers                                                                                                                                                   |
| `form`        | 3     | What a form control shares with its field, fieldset, form and labelable                                         | Core: the field link, control id, control labels, the `CheckedControl` block, validity, the labelable store, null contexts, the value a hidden input submits. Web: the form contexts, `useCheckedControl`, `useFieldValueControl` and its two halves (`attachFocusTarget`, `useFieldNativeInput`), the label fallback, the validity's styling hooks                                                                                                                             |
| `selection`   | 4     | Single and multiple selection, item equality, value labels, serialization                                       | Planned, from `list`'s selection rules and Select.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `composite`   | 5     | A roving tab stop: one item of a group holds the tab stop, and the arrows move it                               | Core: `RovingFocus` (the highlight, its seed, the tab stop guessed before the items register, the skipped items), the step rules, `isRovingMove`. Web: `useRovingFocusRoot`, `useRovingFocusItem`, `CompositeRootContext`, scrolling an item into view, `createCompositeKeyStop`                                                                                                                                                                                                |
| `popup-base`  | 6     | What every popup unit reads of a popup, and the tree of nested popups                                           | Core: `PopupBaseView` (each interaction unit adds its own view over it), `PopupTree`, `BubbleAnswers`, `OpenChangeFacts`, `PopupEvents`. Web: the tree's contexts (`PopupTreeContext`, `PopupNodeContext`) and `INERT_MARKER`                                                                                                                                                                                                                                                   |
| `dismiss`     | 7     | Closing a popup with Escape, a trigger press or a press outside it                                              | Core: `Dismissal`, the dismiss rules and the layers open popups stack in. Web: the Root's document listeners, the trigger's and the popup's handlers, Escape, where a press began, the inside markers (of a popup's ancestors, or of the popup a tooltip is rendered in)                                                                                                                                                                                                        |
| `focus-open`  | 6     | Opening a popup when its trigger takes focus                                                                    | Planned, from `focus`: `FocusOpening` and `useFocusOpen`.                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `focus-scope` | 6     | Where focus goes when a popup opens and returns when it closes; the trap and the guards                         | Planned, from `focus`: the focus rules, the focus manager, the guards, marking outside elements.                                                                                                                                                                                                                                                                                                                                                                                |
| `hover`       | 8     | Opening and closing a popup by hovering                                                                         | Core: `HoverOpening`, `TriggerHover`, `PopupHover`, the hover rules, the safe polygon. Web: `useHoverTrigger` and `useHoverPopup`, the styling hook of a trigger hover never opens from                                                                                                                                                                                                                                                                                         |
| `portal`      | 10    | Web only (core has no portal code): moving a popup's subtree elsewhere                                          | The portal wiring (`useFocusPortal`, and `usePortalMove` for a popup that takes no focus), `PortalElements` and its context, the shared `PopupPortal` part                                                                                                                                                                                                                                                                                                                      |
| `position`    | 7     | Placing a popup against its anchor                                                                              | Core: placement rules, the positioning steps (on `@floating-ui/core`, imported only here), `PositionerStore`, `ViewportContent`, `CursorTracking`, the state of an anchored popup's parts. Web: `usePositioner`, `useCursorTracking`, the shared `AnchoredPositioner`, `AnchoredArrow` and `AnchoredViewport` parts, the scroll locks (`usePageScrollLock`), `PopupLayoutStore`, position styling hooks                                                                         |
| `popup`       | 11    | What every popup shares                                                                                         | Core: `PopupStore` with its open pipeline (`PopupOpenPipeline`) and record (`PopupOpenRecord`), `PopupView`, the behavior row type (`PopupBehavior`), `ActiveTrigger`, trigger registration, `PopupTriggerStore`, `PopupPortalStore`, the Close-part count, the handle base, popup rules and types. Web: `usePopupRootDeps`, `usePopupRoot`, `usePopupUnmount`, `usePopupTrigger`, `usePopupElement`, the shared `PopupBackdrop` part, `PopupDialogContext`                     |
| `list`        | 12    | A list in a popup: its highlight, its trigger's press, its selection rules                                      | Core: `ListNavigation` (its intents and its lifetime), the trigger press rule (`listPressOpen`), the selection, label and autofill-match rules. Web: how its focus moves (`webListFocus`), the list navigation of the trigger, the popup and each item (`useListNavigation…`), `useListTriggerPress`, `listboxProps`, `useListItem` and `useListHiddenInput`                                                                                                                    |
| `filter`      | 13    | A filterable list: query, matching with the locale's collator, visible items, empty, clear                      | Core: `FilterQuery` (the query, its close timing and its reasons), `FilterMatches` (visible items, hidden groups, the highlight they move), `FilterInputModality`, the key-action table (`filterKeyAction`, `isTypingKey`) and the text filter (`createTextFilter`, `localeTextFilter`). Web: `refocusOwner`. Select's filter parts are its first user; Menu's are planned.                                                                                                     |

### Unit anatomy

One idea per file, named `<unit>-<idea>`. A unit's usual files:

- **Core half** (`primitives-core/src/foundation/<unit>/`): `index.ts`, its face, whose first line
  says what the unit is for and which exports only what other folders use; `<unit>-types.ts`, every
  type the unit declares; `<unit>-rules.ts` or `<unit>-<idea>-rules.ts`, pure decisions that reach
  no runes, because Lynx's main thread loads them; one file per block, a `…Session` in plain `.ts`.
- **Platform half** (`primitives-<platform>/src/foundation/<unit>/`): `index.ts`; a wiring per block
  a part drives, `use<Block>(store, () => options) → { props, …named }`; files that read the
  platform into facts or carry out effects; `<unit>-markers.ts` (internal names, on the web data
  attributes), `<unit>-attributes.ts` (public styling hooks), `<unit>-context.ts` (a context two
  components read), and the parts the unit ships.

## Blocks

### Blocks and members

The last word of a class name says its kind ([GLOSSARY.md](GLOSSARY.md#name-endings)): a `…Store` is
a part's state over time, built by a part; a `…Session` is one gesture or press as a plain record;
any other block is a noun for what it holds or does (`Controllable`, `Presence`, and `Dismissal`,
which turns platform facts into the store's intents). A component's `…Handle` is the object a user
creates to drive it.

| Member          | Writes?                                     | Called by                                                                                |
| --------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **intent**      | Yes; may refuse, and then returns `boolean` | A part or a wiring, for a user's change                                                  |
| **command**     | Yes, the block's own state                  | Only the block's owner, or a platform driver. A pushed fact is a command (`measured(…)`) |
| **query**       | Never                                       | Anyone with the block                                                                    |
| **`connect()`** | Starts effects, watches and joins           | The owner, once                                                                          |

Anything handed over (to a part, a driver or a callback) is an arrow field; queries and `connect()`
are methods; a method a handle subclass overrides stays a method. A public member that no other file
uses is `#` private.

### Stores

A store is a part's own runes class in core: one per component (`SwitchStore`, built by its Root), a
`<X><Part>Store` for a part that holds state its root doesn't, and in a unit, a store for what a
shared part holds (`PopupTriggerStore`, `PositionerStore`). `PopupStore` is the shared object each
popup kind owns: the kind declares `readonly popup` and assigns it in its constructor
(`this.popup = new PopupStore(props, { ...deps, kind, hooks, answers })`). `PopupStore` owns the
open pipeline (`PopupOpenPipeline`) and the kind's fixed answers, from the kind's behavior row; the
kind passes hooks for its steps and a plain function for each answer that follows its live state.

- **Five numbered sections, in order:** `// 1. Inputs`, `// 2. Owned objects`, `// 3. State`,
  `// 4. Intents`, `// 5. Lifetime`.
- **Built one way:** `new XStore(props, deps)`. `props` is one function returning everything that
  can change, called inside deriveds and intents, never copied. `deps` is one object with what is
  fixed: each `$bindable` as a `Bound` under the prop's name (`checked: bound(get, set)`), the views
  of the blocks it needs, ids made once, the platform services it uses, a fixed variant. A store
  with no props takes `(deps)`. Every other block takes `(props, deps)` too, named `…Props` and
  `…Deps`; a value class (`SafePolygon`, `Timeout`) takes its values in order.
- **The constructor is pure.** It reads no context and starts no effect, so a handle can build a
  store at module scope. `connect()` holds the lifetime work; the part that builds the store calls
  it once, and a store connects what it owns.
- **Intents and commands are the only writers,** both arrow-function fields. An intent's arguments
  are the value it proposes, the change details, then the facts. One that can be refused returns
  `boolean`, and it refuses a user's change on a control that is not interactive, so a part never
  decides that.
- **Pure decisions** live in `<x>-rules.ts`: plain values in, plain values out.
- **State comes from core.** A part's public state is `store.state`, a `$derived` named
  `store.<part>State`, the `state` of a store the part builds, or, when it reads two stores, a store
  method taking the other (`select.popupState(positioner)`) or a rule. Every platform renders the
  same object.
- A store owns what it shares with other stores instead of extending it; handles keep their one
  base. Public fields state their type; private state is a `#` field. An answer that follows live
  state is a plain function the owner passes (`hoverPopupEnabled: () => !this.disabled`), cached by
  the object that reads it; no private `$derived` whose only reader is that function. Never a
  `$derived` of a constant.

**Classes.** Public state is a `readonly` field with `$derived`, or a getter over a private field; a
user's change is an intent, never a public setter. A public field that only re-reads another
reactive field is a getter. `$state` only for what something reactive reads; `$state.raw` for an
element, a foreign object, and data that is replaced and never mutated. `protected` only for what a
handle subclass passes or overrides. A constant that depends on nothing in the instance is made
once: in `<script module>` when one component uses it, in a `.ts` file when anything else imports
it.

### Deps

What a block needs comes in its deps: the stores of the blocks it works with, the platform services
it uses, and fact functions.

- **A block names the platform services it uses** (`scheduler`, `focus`), never the whole `Platform`
  and never through a parent. A fact it pulls is a named function returning plain values.
- **A part's store takes its root's store** (`TabsTabStore` takes `TabsListStore`). Where a reader
  needs less, or the store's value generic gets in the way, the provider publishes a narrower
  `…View` (`AccordionRootView`, `RadioGroupView`), and its context holds that.
- **A lower unit never imports a higher one to read it.** It declares a view of what it reads in its
  own types file, over a shared base where several units read the same thing (`DismissPopupView`
  over `popup-base`'s `PopupBaseView`), and the higher unit satisfies it as it is.
- A provider a part may sit outside has a null object for it (`form-null.ts`).

### Contexts

Defined with `defineContext` in the platform's `<x>-context.ts`, named `<X><Part>Context`; core
never reads one. The root calls `Context.set(…)`, the others `Context.get("<X>.<Part>")`, which
names the part in its error, or `Context.getOr(null)` for an optional parent. A context that has a
value outside any provider (a null field, the `ltr` direction) carries it:
`defineContext(provider, { fallback })`, read with `Context.current()`. A context holds a store, a
narrower `…View`, or a plain id. A context two components read lives in the `foundation/<unit>/` of
its idea.

### Effects

- Reach for a `$derived` first, then the event handler, then an attachment, then `watch`, and only
  then `$effect`. A reset on a change is written in the intent that makes it.
- A reaction from one store to another is a `watch` in the reacting store's `connect()`. A store
  never writes another store's state from an effect. Effects in parts and wiring are for the
  platform only: native input values, measuring, focus, listeners.
- Deriveds are pure. Teardowns read captured values, never props.
- The library behaves the same with Svelte's `experimental.async` on and off, so a decision is made
  in the handler or intent, not in an effect that hopes to run first.
- **`untrack` only where a reaction is running:** inside `$derived`, `$effect`, template expressions
  and attachment bodies, and what they call synchronously. The reaction owns its `untrack`: an
  effect or attachment that calls an intent wraps the call. A `watch` callback, a teardown, a
  handler Svelte attaches, component setup and promise, timer and frame callbacks run untracked
  already. Building blocks called from anywhere, our listeners for synchronously fired events
  (`el.focus()`, `dispatchEvent`, a removal that fires `blur`) and a public call a user's effect may
  make untrack their own reads, saying why. Never use `untrack` to silence a loop.
- **`watch`:** the callback runs untracked; its cleanup runs before the next callback and on
  destroy. Return a cleanup; `getAbortSignal()` belongs in `$effect` only.
- `flushSync` only where the code after it must see the change applied (a handler that reads the
  DOM, an intent whose change an animation or a field must read at once), from a handler, a timer or
  a microtask, with a comment. On Lynx it runs the background thread's effects and adds no patch.

### Errors and warnings

| Situation                         | What happens                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| The part can't work               | `throw`, the same in every build (a part outside its root)    |
| The usage is wrong but renders    | `error(…)`: `console.error`, development only, each text once |
| The usage is probably not meant   | `warn(…)`: `console.warn`, development only, each text once   |
| The user did something it refuses | Nothing: the intent returns `false`                           |

Every message starts with `Sohedra: `; core's kernel `warn` and `error` add it and run only when
`DEV` from `esm-env` is true. A message names the parts the user wrote, says what is wrong, then
what to do: `Sohedra: <Popover.Trigger> must be placed within <Popover.Root>.` No message names a
store or a context.

## The ten flows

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
| **F9 move**          | An input becomes a move               | A platform's key map gives a move from the `move` unit, or a press key from `press`; stores never see key names     |
| **F10 announcement** | Screen readers are told something     | Core asks the platform's announcer                                                                                  |

**Threads.** Each flow runs where its input arrives. On Lynx, core and Svelte run on the background
thread and F8 runs on the main thread; only plain values cross between them. Core's modules also
load on the main thread to draw the first frame, but no effect or `connect()` runs there, so a
store's constructor and Lynx's `Platform` must build there, as on a server.

## The Platform contract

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
  store that needs it, absent where the platform lacks it (haptics, pointer lock). A `Platform`
  member never means "skip". Partial support inside a service is a synchronous `supports(kind)`
  member or a wider return type, never a throw or a promise.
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

## Parts

A part is one `.svelte` file: a `<!-- @component -->` doc comment, a script with numbered sections,
then one `<Part>` (or, for a part built on a shared part, that component as its only node).

| Section                   | Holds                                                                                           | Never holds                   |
| ------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------- |
| `// 1. Props`             | `$props()` with `$bindable` props, `ref = $bindable(null)`, `...rest`; `$props.id()`            | Logic                         |
| `// 2. Store and context` | `Context.get()`, or `new XStore(…)`, `store.connect()`, `Context.set(store)`                    | Effects                       |
| `// 3. Shared behaviours` | `use…` calls and the one-line values they take or give (`bound(…)`, `$derived(trigger.store)`)  | A behavior `if`               |
| `// 4. Own wiring`        | Handlers, the part's own attachments, one merged `own` props object, functions the root exports | A decision about what happens |

A section with nothing in it is left out; the others keep their numbers.

- **`Part`** renders the element: `tag`, `state`, `attrs`, `bind:ref`, `user`, `after`, `body`, and
  the part's own props. One merge order: state hooks, own props, `bind:ref`, the user's props,
  `after`. The user's `class` goes in front of the part's, the user's `style` after it. Without
  `attrs`, each state field renders as `data-<field>`. On Lynx, `after` also holds what must stay
  the part's (a `style` there follows the user's), and `hidden` takes the element out of the layout
  last.
- **Handlers** are `const`s typed with Svelte's handler types, and a handler calls one intent. A
  platform guard stays in the handler: a prevented event, a mouse button other than the main one,
  IME composition, a virtual click. Own props that handle the same events as a wiring's are merged
  once, in a stated order: `const own = $derived(mergePropsN([{ onclick }, trigger.props]))`.
- Markup beside the part's element (a hidden input, focus guards) is a plain element with one
  spread, never a component: a component beside a node adds a hydration marker to the server HTML.
- Every platform uses the same Svelte features: an attachment for an element, `on` from
  `svelte/events` for a listener (except where [§ Wiring](#wiring) keeps a native one), `bind:` only
  for what the user binds.
- **No element `bind:value` or `bind:checked`, on the web too.** A change callback needs the event
  and its details, and a refused change must revert at once, where Svelte's binding reverts after a
  `tick()`. The control wiring (`primitives-web/src/foundation/form/form-value-control.svelte.ts`,
  `form-checked-control.ts`) does what the binding would.
- **Server-only exceptions, web only:** `{@html}` for a script that runs before hydration
  (`tabs-indicator.svelte`, `slider-thumb.svelte`) and `<svelte:head>` for a style the server sends
  until the browser places its own (`scroll-area-root.svelte`). Nothing else uses them.
- No DOM while a part initializes. Parts render on the server.

## Wiring

A wiring function is what a part calls in section 3. It translates events into intents and applies
store state; it decides nothing.

- **Two forms.** The direct form, `useX(view, () => options, fixed?)`, or `useX(view)`: the first
  parameter is the store, or its narrower `…View`, that the wiring drives. The options form,
  `useX(() => ({ popup, … }), fixed?)`, for a trigger-side wiring whose popup can change while the
  trigger is mounted, because a handle gives it another store (`useHoverTrigger`,
  `useDismissTrigger`, `useOpenMethod`, `useTriggerFocusGuards`, core's `useTriggerRegistration`).
  `fixed` is read once: ids and the part's public name.
- **Options** are read inside deriveds and handlers, never destructured at init. A value the wiring
  writes back (`bind:inputRef`) is a `Bound` the part makes once.
- **It returns `{ props, …named }`:** `props` for the part's element, one named props object per
  element beside it (`hidden`, `guardBefore`), and read-only values the part needs. Its attachment
  rides inside the props, under a key made once when the wiring is called.
- **Props types:** `Props` for what reaches `Part`; Svelte's element attribute types for props
  spread on a plain element.
- **`after`** is a function for `Part`'s `after`, for handlers that must wrap the ones merged before
  them (button semantics, a field's validation props).
- It starts its own effects when it is called. Its result has no `connect()`. `attach…` returns one
  attachment for a part's own work on its element.
- **Listeners outside the element** use `on` from `svelte/events`, inside an effect or an
  attachment, except where it is unsafe: pointer, touch and wheel listeners that must be live at
  once, and non-capture listeners on elements a portal renders outside the app root. Those stay
  native `addEventListener`, each with a comment saying why.
- A popup's inner wirings take the one `PopupView`.

## Folders and files

Each package's `src/` holds `components/<name>/` for one component's code, `foundation/<unit>/` for
code several components share, and the entry `index.ts`. `scripts/primitives-layout.ts` checks the
layout: flat folders, every file named `<folder>-<idea>`, `.svelte.ts` exactly when the file uses
runes, one class per file, every type a folder declares in `<folder>-types.ts`, and the role
endings. What a check can't see:

- **One idea per file, named as a noun.** State, decisions and helpers of one idea stay together.
  The file and its main export name the same idea (`useHoverTrigger` in `hover-trigger.svelte.ts`);
  the few exceptions are listed, with their reasons, under `layout` in the package's
  `exemptions.json`, or in the check for a file name every package shares.
- **When code gets its own file:** a class, a component, pure decisions (`<x>-rules.ts` from the
  start), a wiring once a second part needs it (a unit once a second component does), and any other
  function once a second file needs it. Code nobody uses yet moves in with its first user, unless
  that user is the next component to move in.

A component's file set; every platform uses the web's names:

```

```

primitives-core/src/components/switch/ switch-store.svelte.ts the store switch-types.ts state,
change reasons and details, generic over the platform index.ts what the platforms import
primitives-web/src/components/switch/ switch-root.svelte one file per public part: <x>-<part>.svelte
switch-thumb.svelte switch-attributes.ts styling hooks: the data attributes, and the state mapping
switch-context.ts the component's contexts, typed for the platform switch-types.ts public types:
props, and core's types at the platform's types switch-parts.ts the namespace: Root, Thumb index.ts
the namespace, the types, the attribute constants

```

```

Added only when needed: `<x>-rules.ts`, `<x>-<part>-store.svelte.ts` and `<x>-handle.ts` in core;
`<x>-<thing>.svelte.ts`, `<x>-<part>-<piece>.ts` and `<x>-<part>-rules.ts` on a platform.

### The package standard

Every primitives package has the same files, manifest fields, scripts, export conditions and Svelte
peer range, so a reader who knows one knows them all; `scripts/primitives-packages.ts` checks each
and lists a platform's own need as an exemption with its reason. A new platform package is also a
platform in `scripts/platforms.ts`, an area in `scripts/expert-scope.ts` and a package in Renovate's
Svelte hold (`.github/renovate.json`). Which package has which component is generated into
[docs/components.md](../../docs/components.md).

### The mirror rule

Where a platform has to answer core, the seam is core's, and every platform fills it under the same
name, so a reader who knows one platform's folder knows the others'. `scripts/primitives-mirror.ts`
checks the mirrored folders and the measure role.

- **Seams:** an interface a platform implements lives in core's `<unit>-types.ts`, added only when
  core needs that platform's answer (`PositionMeasure`).
- **Roles:** `<unit>-measure.ts` implements core's `<Unit>Measure` and reads the platform into
  facts; `<unit>-watch.ts` makes core run again when those facts change; `<unit>-<block>.svelte.ts`
  is the wiring; `<unit>-<part>.svelte` is a part. A platform has no file for a role it doesn't
  need.
- **Mirrored folders:** a folder two platforms have holds the same file names, its `index.ts` and
  `-types.ts` aside. A file only one platform needs is listed under `mirror` in its package's
  `exemptions.json` with its reason; a reason starting `todo:` is a mismatch still to fix, and the
  list only shrinks.
- **Public parts** and their props are the same on every platform; internals are free. A part that
  renders an element passes its state to `children` as `{ state }` on every platform, which is how a
  platform without styling hooks (the terminal, which has no `-attributes.ts` file) shows it.
- **Tests:** behavior is tested in core; a platform tests its wiring and what only it has.

### Imports

- **Order:** Svelte, other packages, core, then this package's `foundation/`, then the component's
  own files. Types with `import type`, or `type` inline in a mixed import. Specifiers name the file
  with `.js`; inside a package imports are relative, across packages they use the package name.
- **Through the face:** a component reads a unit, and a platform reads core, only through an
  `index.js`. A unit imports its own files by name, a lower unit through its `index.js`, and no
  component. The kernel imports nothing else of its package.
- **A rules file reaches no runes:** it imports another unit's pure files by name, never an
  `index.js`, and nothing of Svelte.
- **A component imports another only from a written list:** one built on another (AlertDialog and
  Drawer on Dialog; ContextMenu and Menubar on Menu, and Menu on them; Autocomplete on Combobox;
  Accordion on Collapsible; Input on Field; PasswordField on Field and Input), a control and its
  group or container (Checkbox, Radio and Toggle with their groups; Menu, Popover, Select and
  ToggleGroup in a Toolbar), and Separator as it is. An idea two components share that isn't on the
  list moves to a unit.

## The public API

- The public API is the upstream library's, always: parts, props, state, styling hooks. Its public
  functions (`useFilter`, `createHandle`) keep their names; a `use…` follows our meaning, called
  once while a part initializes. Components it lacks come from UI SDK (vercel-labs/ui), in its
  style.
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
  exported flat (`SwitchRootProps`). Exports are explicit: one subpath per component and a root
  entry; core adds one `./foundation/<unit>` subpath per unit for the platforms.
- Not public: stores, contexts, wiring, rules, and a handle's store.
- An improvement over the behavior users expect is fine when it is clearly better and cheap; it is
  written down as behavior. While there are no users, a public change needs the maintainer's word,
  with no deprecation period.
- Modules have no side effects: no listener, registration or DOM read at the top level. Page-wide
  facts at module level are the narrow exception, each with a comment saying why.

## Rendering contract

- **Accessibility.** Role and state attributes are written on the `<Part>` tag from store state.
  Attributes that link elements (`aria-labelledby`, `aria-controls`) come from the wiring that owns
  the link, and after the first effects name an id only while its element is in the document. Core
  moves focus only through `platform.focus`. On Lynx, a part sets every stable `accessibility-*`
  attribute that describes it, also where an engine drops it today.
- **Claimed ids.** A part whose id another element names (a Title, Label, Description, Legend or
  Error) claims it on its owner's `ClaimedValue`, which reserves a default id from the owner's own.
  It claims the id its element renders with, read in the browser (`attachRenderedId`). On the server
  and in the client's first render the owner names what it assumes: a part rendered inside the named
  element is assumed there; a Label once it has rendered; an Error while it shows. The owner's first
  effects end the assumptions. Ids come from `$props.id()` through `sohedraId(uid, suffix)`; a part
  renders `partId(id, generated)`, so an `id` prop that is `undefined` or `null` keeps the generated
  id.
- **Styling hooks.** The web exports `<X><Part>DataAttributes` and `<X><Part>CssVariables`, each
  entry with a doc comment, and maps state to them with a `…StateMapping` in `<x>-attributes.ts`,
  which holds styling hooks only, never ARIA. Lynx exports `<X><Part>Classes`, one `ui-<state>`
  class per web attribute. A value that changes every frame is a CSS variable on the web and a
  main-thread value on Lynx, never store state.
- **Server rendering.** Effects and attachments don't run on the server, so code that needs an
  element lives in one. Ids and claimed ids' links match between server and browser. Before
  hydration, only a Positioner's position and focus guards may differ.
- **Events.** `mergeProps` chains handlers of one event, rightmost first, so `after` runs first,
  then the user's handler, then the part's own: a user calls `event.preventSohedraHandler()` to skip
  ours. A component stops an event's propagation only where its behavior needs it. Core never makes
  an event: the platform passes its own with the details (`{ event, trigger }`).

## Components

- **Built from units.** A component's stores take views of units and of each other, its parts read
  them through contexts, and it adds no new flow.
- **A component on some platforms only** (pull to refresh on Lynx) takes its API from the upstream
  library, then UI SDK, then the platform's own element, in that order, and is discussed first. It
  lists its platforms, keeps its decisions in core and wraps the platform's element where there is
  one. A component whose core would be an engine an established library provides (rich text, code
  editors, charts) belongs to the registry.
- **The page** is the only code that sees every component instance, through opt-in entries, so an
  app that imports none of them pays nothing: `agent` (the bridge) and `observe`, later `history`,
  `overlays` opened from code, and app-wide `shortcuts`. A kernel hook hears each instance made,
  destroyed or changed, and stays empty unless a page entry is imported. A Store offers an **agent
  description**, a view with an inert default: its actions (intent names), its items, what opening
  it reveals, and what is secret.
- **The agent layer** (planned) adds no flow, face or service. An agent's action is an F1 intent
  with source `"agent"`, so disabled controls refuse it and `on…Change` with `cancel()` is the app's
  veto. The bridge (`snapshot`, `query`, `act`, `subscribe`) is platform-free, in core's page layer.
  A platform supplies reading accessible names and text, the permission marks (on the web
  `data-agent-confirm`, `data-agent-secret`, `data-agent-hidden`) and the transport (WebMCP on the
  web). `source` on change details becomes public when the agent layer ships; it carries only what
  is known for sure, and is not a security boundary. It follows the convention UI SDK and Bits UI
  share (tool names and shapes, `registerTools`, the `data-agent-*` marks).

## Rules

A rule is the one way a job is done wherever it appears: opening a popup, holding a value a user can
bind, mounting a part while it animates out. Before you write code that does one of these jobs, use
its way and start from its twin. A change that settles a new rule adds its row, converts every place
that does the job another way, and adds the check where a script can see the other ways. Paths are
under `packages/`; "Review only" means a reviewer checks it. Flows F2, F8, F9 (except press keys)
and F10 get their rules as the units that carry them convert (`scroll`, `text`, `gesture`, `move`).

| Flow or unit | Rule                          | The one way                                                                                                                          | Twin                                                                              | Check                                                      |
| ------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| F1           | Controlled values             | `Controllable` with the `Bound` from the store's deps                                                                                | `primitives-core/src/components/switch/switch-store.svelte.ts`                    | Review only                                                |
| F1           | Disabled and interactive      | The store's `disabled` and `interactive` deriveds; intents refuse                                                                    | `primitives-core/src/components/switch/switch-store.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| F1           | User changes                  | A `UserChanges` the store owns; the web's native-input mirror reads it                                                               | `primitives-core/src/components/slider/slider-store.svelte.ts`                    | Review only                                                |
| F3           | Focus                         | The rules in `focus-return-rules.ts` over what the platform measures; the platform keeps listeners, timing, guards, trap, `.focus()` | `primitives-core/src/foundation/focus/focus-return-rules.ts`                      | `scripts/primitives-concepts.ts`                           |
| F4           | A child joining its parent    | From the child's `connect()`: an id through a `ClaimSlot`, an ordered member through `CollectionItem`, the rest `register(view)`     | `primitives-core/src/components/drawer/drawer-stack.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| F5           | Store lifetime                | One `connect()` without arguments; late inputs are deps, the order observer is the `Platform`'s                                      | `primitives-core/src/components/drawer/drawer-stack.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| F5           | Reactivity: tracking          | The reaction wraps the call it makes in `untrack`; intents stay plain                                                                | `primitives-core/src/components/tabs/tabs-panel-store.svelte.ts`                  | `scripts/primitives-tracking.ts`                           |
| F6           | Notifications between objects | An `Emitter` the sender owns; `on` returns the removal                                                                               | `primitives-core/src/foundation/kernel/kernel-emitter.ts`                         | `scripts/primitives-concepts.ts`                           |
| F7           | Presence                      | A `Presence` the store owns, over its `open`                                                                                         | `primitives-core/src/foundation/indicator/indicator-store.svelte.ts`              | `scripts/primitives-concepts.ts`                           |
| F9           | Press keys                    | The platform's key map names the key (`readPressKey`); core's `pressesOnKey` decides, in the platform's `useButton`                  | `primitives-opentui/src/foundation/button/button-semantics.ts`                    | Review only                                                |
| Parts        | Parts                         | One `.svelte` file that renders one `Part`                                                                                           | `primitives-web/src/components/switch/switch-thumb.svelte`                        | `scripts/primitives-layout.ts`, `scripts/styling-hooks.ts` |
| Parts        | Store state                   | `$derived` over the inputs; a fixed value is a plain one                                                                             | `primitives-core/src/components/switch/switch-store.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| Parts        | A part's state                | Its store's `state`, `<part>State`, `<part>State(other)` or a core rule                                                              | `primitives-core/src/components/select/select-store.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| Parts        | Contexts                      | `defineContext` on the platform; a fallback where it has one                                                                         | `primitives-web/src/foundation/form/form-context.ts`                              | `scripts/primitives-concepts.ts`                           |
| Parts        | Listeners                     | `on` from `svelte/events`; native only with a comment saying why                                                                     | `primitives-web/src/components/navigation-menu/navigation-menu-positioner.svelte` | `scripts/primitives-concepts.ts`                           |
| `popup`      | Popup kinds                   | The kind's store owns a `PopupStore` built from its row                                                                              | `primitives-core/src/components/popover/popover-store.svelte.ts`                  | `scripts/primitives-concepts.ts`                           |
| `popup`      | The open record               | The `PopupOpenRecord` its `PopupStore` owns, kept private                                                                            | `primitives-core/src/foundation/popup/popup-open-record.svelte.ts`                | Review only                                                |
| `dismiss`    | Dismissal                     | The `Dismissal` its `PopupStore` owns                                                                                                | `primitives-core/src/components/dialog/dialog-store.svelte.ts`                    | `scripts/primitives-concepts.ts`                           |
| `hover`      | Hover                         | The `HoverOpening` its `PopupStore` owns                                                                                             | `primitives-web/src/foundation/hover/hover-trigger.svelte.ts`                     | Review only                                                |
| `position`   | Positioning                   | The web's `AnchoredPositioner`; a kind's defaults come from its row; its props extend `AnchoredPositionerProps`                      | `primitives-web/src/components/popover/popover-positioner.svelte`                 | `scripts/primitives-concepts.ts`                           |
| `composite`  | Keyboard navigation           | `RovingFocus` for a composite's tab stop, `ListNavigation` for a list in a popup; both own or read an `OrderedItems`                 | `primitives-core/src/foundation/list/list-navigation.svelte.ts`                   | Review only                                                |
| `list`       | List popups                   | `listPressOpen` in core; `useListTriggerPress`, `listboxProps` and `useListHiddenInput` on the web                                   | `primitives-web/src/components/select/select-trigger.svelte`                      | `scripts/primitives-concepts.ts`                           |
| `form`       | Value controls                | Two halves: `attachFocusTarget(link, holder)` and `useFieldNativeInput(view, mirror)`                                                | `primitives-web/src/components/number-field/number-field-root.svelte`             | `scripts/primitives-concepts.ts`                           |

What the table can't hold, by rule:

- **Disabled and interactive.** A control's store derives `disabled`: its own prop `||` the
  `disabled` of each part it sits in (its group, item, toolbar, Field, and the Field's Fieldset, a
  `fieldset` dep that is `NULL_FIELDSET` outside one). A part that adds its own `disabled` has a
  store for it. A control with `readOnly` derives
  `interactive = $derived(!this.disabled && !this.readOnly)`; parts and wiring read the two fields
  and never combine them.
- **User changes.** A value control's store records each accepted user change (with the inputs it
  moved); a control whose changes commit (Slider) also commits. On the web, the native-input half's
  mirror fires `input` and `change`; nothing else counts user changes.
- **Focus.** `focus-return-rules.ts` decides from facts the platform passes: what a focus option
  chooses, the element focused on open, the element remembered before it, the input that closed the
  popup, the changes that skip the return, the return target and the history fallback. Focus that
  moved elsewhere after the open stays there (`focusMovedAway`). The web's focus manager measures,
  applies the outcome, and keeps the guards and the modal trap. A kind's own reasons for no return
  stay in its rules (NavigationMenu's `returnsFocusAfter`).
- **A child joining its parent.** It joins once, from its own `connect()`, and gets a release back.
  `register(view)` keeps the child in the parent's `RegisteredViews`, which derives its counts,
  heights and flags. A child never writes its parent's state from an effect, and never takes back in
  a cleanup what it wrote; an event-ordered fact is a value the child records and its view exposes.
  A value written every frame stays a call into the parent's `FrameChannel`. A core building block
  (`ClaimedValue`, `LabelableControlId`) is built by the store it belongs to, never by a part.
  Intents are named for the change they propose, never like a handler (`on…Change`).
- **Store lifetime.** An input that arrives from the platform (how focus moves, a dialog's view) is
  a dep given at construction. The order observer is `Platform.order.observe`, an optional member: a
  platform without it keeps registration order.
- **Reactivity: tracking.** See [§ Effects](#effects). A store built inside a `$derived` keeps an
  `untrack` in its constructor, under a comment starting "Untracked:". An intent's `untrack` names
  its caller.
- **Notifications.** A listener keeps what `on` returns and calls it to stop; there is no `off`.
  `FrameChannel` is not a notification: it carries one value per frame. A store never listens to its
  own emitter: it calls the step itself.
- **Presence.** On the web, `attachPresenceExit` or `usePopupUnmount` waits for the exit animations;
  a popup whose animations run on another element gives `usePopupUnmount` that `element`. A part
  that animates in on the first render passes `animateInitialOpen` in the presence's deps.
- **A part's state.** In order of preference: the part's own store's `state`, its parent store's
  `<part>State` derived, a store method taking the other store, or a core rule over store states. A
  part whose state is only its own props writes that literal; one with no state uses a constant.
- **Contexts.** A store with a value generic publishes a `…View` typed without the value, and its
  context holds that. Core deps that come from a context are required: the part passes the context's
  fallback.
- **Listeners.** `addEventListener` stays only where `on` is unsafe or has no part (pointer, touch
  and wheel listeners that must be live at once; non-capture listeners on an element a portal moved
  outside the app root; an `AbortSignal` or a `CloseWatcher`), with a comment above saying why.
- **Popup kinds.** The kind's store builds its `PopupStore` with the kind's behavior row
  (`components/<name>/<name>-behavior.ts`, typed by `PopupBehavior`), `hooks` and `answers`. A fixed
  answer is a row field, never a constant or a check of the kind's name. No store extends
  `PopupStore`, and popup code has no `as unknown as`.
- **The open record** holds the last change's reason, the open method, the open event and its type,
  the stored instant type, whether a close waits for `unmount()`, the open value heard and the one
  requested, and the session a late `preventUnmountOnClose()` belongs to. The pipeline tells it each
  step (`accept`, `hear`, `follow`, `announce`, `opened`, `closed`, `unmounted`,
  `preventUnmountFrom`, `triggerChanged`), and the record decides what each keeps. Parts write
  through `PopupStore`'s intents and read its getters. A new fact about an opening goes in the
  record.
- **Dismissal.** A kind gives `dismissProps` in its `answers`; open popups stack in
  `primitives-core/src/foundation/dismiss/dismiss-layers.ts`. Whether Escape and outside presses
  also reach a popup's ancestors is the kind's `dismissBubbles` answer, which `PopupStore` derives.
- **Hover.** `PopupStore` owns a `HoverOpening` when the kind's row has `hover`; `useHoverTrigger`
  and `useHoverPopup` build its two sides. The Tooltip is the twin for a whole hover popup.
- **Positioning.** A Positioner part renders `AnchoredPositioner` and passes no default; its props
  type extends `AnchoredPositionerProps<State>` and declares again only a member whose default
  differs. Lazy flipping keeps a flipped placement while the popup is mounted. Select,
  NavigationMenu and Toast keep their own Positioner parts on `usePositioner`.
- **Keyboard navigation.** A composite widget (Toolbar, Tabs.List, ToggleGroup, RadioGroup,
  NavigationMenu's lists) owns a `RovingFocus` and sets the button unit's `InCompositeContext`. A
  list in a popup owns one `ListNavigation`, given the platform's `ListFocus` in its deps.
- **List popups.** On the web, `useListTriggerPress` opens on `mousedown` and closes what a press
  opened on a release outside. The element holding the items takes `listboxProps`. None of these
  name Select: Combobox and Menu take them as they move in.
- **Value controls.** The focus-target half goes on the element a form focuses and holds the field's
  focused state for `holder` (the control's `FieldControlLink`, or the store of a part that shares
  it): `link.focus(holder)` and `link.releaseFocus(holder)` are the only way to it. The native-input
  half goes on the input that holds the field's native validity: it registers it, follows a form
  reset and ends the merge chain with the field's ARIA; a `mirror` input also shows the store's
  value and announces the user's changes. Field.Control's one element is both halves
  (`useFieldValueControl`).

## Recipes

What several components do the same way is written once, as a shared wiring, a shared part or a core
block, which every member calls; what differs is passed by name. Most parts need none: they read a
context and render one `Part` (`switch-thumb.svelte`). Paths are under `src/foundation/`.

| Recipe                      | Shape                                                                                                                                         | Where                                    |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Popup root                  | `usePopupRootDeps(defaultPopupId)` spread into the store's deps, then `usePopupRoot(store.popup)`; the Root exports `close()` and `unmount()` | web `popup/popup-root.ts`                |
| Popup trigger               | `usePopupTrigger(root, () => ({ handle, id, disabled, data, hover }), { part })`, its state from a `PopupTriggerStore`                        | web `popup/popup-trigger.svelte.ts`      |
| Popup element               | `usePopupElement(store.popup, () => options)`; the part passes only what it knows (`initialFocus`, `finalFocus`)                              | web `popup/popup-element.svelte.ts`      |
| Portal, Backdrop            | The shared parts `PopupPortal` (on `useFocusPortal`, or `usePortalMove` without focus) and `PopupBackdrop`                                    | web `portal/`, `popup/`                  |
| Positioner, Arrow, Viewport | The shared parts `AnchoredPositioner`, `AnchoredArrow`, `AnchoredViewport`, on `usePositioner` and core's `PositionerStore`                   | web `position/`, core `position/`        |
| Close                       | `useButton` and one intent; core's `useClosePart(popup)` counts it, since a modal traps focus only with a Close inside                        | core `popup/popup-close-parts.svelte.ts` |
| Handles                     | One handle base in core; each `<x>-handle.ts` names its store class and public type                                                           | core `popup/popup-handle.svelte.ts`      |
| Claimed ids                 | `useClaimedId(owner.titleId, () => ({ id }), { defaultId })`; the owner's `ClaimedValue` reserves the default id                              | web `kernel/kernel-claim.svelte.ts`      |
| Pressable parts             | `useButton(() => ({ disabled, native, composite, focusableWhenDisabled }))` returns `{ after }`                                               | web `button/button-semantics.ts`         |
| Checked control             | `useCheckedControl(store, () => options)` returns `{ id, props, after, hidden, unchecked, input }`                                            | web `form/form-checked-control.ts`       |
| Indicator with an exit      | One `IndicatorStore` in core, one shared part each member renders with its own state                                                          | core `indicator/`, web `indicator/`      |
| Value control in a Field    | `useFieldValueControl(store)`, from `attachFocusTarget` and `useFieldNativeInput`                                                             | web `form/form-value-control.svelte.ts`  |
| List popup                  | `useListHiddenInput`, `useListItem`, `useListNavigationTrigger`, `useListNavigationPopup`, `useListTriggerPress`, `listboxProps`              | web `list/`, core `list/`                |
| Roving focus                | `useRovingFocusRoot(roving)`, `useRovingFocusItem({ roving, entry })`, with the item's `CollectionItem` in its core store                     | web and core `composite/`                |
| Disclosure                  | Core's `CollapsibleStore` and `CollapsiblePanelStore`; `useCollapsibleToggle` and `useCollapsiblePanelMotion` on the web                      | `components/collapsible/`                |

- **Popups:** Popover, Select, Tooltip, PreviewCard, NavigationMenu, Dialog, AlertDialog and Drawer;
  Menu and Combobox as they move in. Which interactions a trigger and a popup element have is a
  fixed answer of the kind's behavior row, not a list of `use…` calls in each part. Tooltip joins no
  popup tree and PreviewCard joins one only inside another card; both take no focus. AlertDialog and
  Drawer are Dialog's store with another `variant`; a dialog has no Positioner, so its Root locks
  the page scroll.
- **Checked controls:** Switch, Checkbox and Radio. Their stores stay separate; what differs is
  passed by name (`inputOwner`, `inputValidation`, `skipsPrevented`).
- **The native input round trip,** for every control with a native or hidden input, since form
  libraries, password managers and agents see the form only through its inputs: a user's change
  fires bubbling `input` then `change` on the input, once; a refused or canceled change fires
  neither, and a value the app sets fires nothing. A value set from outside goes to the store's
  intent, with its refusals, and the wiring sets the input back when the intent refuses. The server
  renders what the browser would submit and validate.
- **Pressable parts:** Button, Toggle, Toolbar.Button, PasswordField.Toggle, and the popups' Close
  parts and triggers. **Providers** (DirectionProvider, CSPProvider) render no element and set a
  kernel context whose fallback parts read with `current()`.
- **Roving focus:** RadioGroup, Toolbar and ToggleGroup. **Claimed ids:** Popover's Title and
  Description, Field's Label, Description and Error, Fieldset's Legend, Select's GroupLabel, and the
  Labels of Meter, Progress and Slider. **Value controls:** Field.Control, Input and
  PasswordField.Input on one element; the list hidden input, NumberField, OTPField and Slider on
  two.
- **Not a family:** Meter, Progress and Slider share part names, not behavior.

## Exceptions

An exception is legitimate only when it is **named** next to the rule it bends, **justified** by a
platform limit or the upstream library's behavior, **known to the checks**, and **rare**. One that
recurs is a missing unit or flow. The true exceptions today:

- Toast waits on its own exit: its trigger is list data, not a `Presence`.
- `Collapsible.Trigger`'s `disabled` replaces its root's (`??`); Accordion's and Tooltip's triggers
  add theirs.
- The web's server-only `{@html}` and `<svelte:head>` ([§ Parts](#parts)).
- `Toolbar.Link` has no store.
- Shared-element transitions and context-menu previews the OS owns.
- Parts that follow the part shape and no recipe: Drawer's swipe parts, Slider's Thumb and Control,
  Combobox's Input, NavigationMenu's Trigger, Positioner, Popup and Arrow, ContextMenu's Trigger,
  Menu's filter and submenus, Toast, ScrollArea, Tabs' Indicator, OTPField's Input, and the focus
  manager.

## Lining up with upstream

The public API and behavior come from Base UI. Each unit lines up with Base UI's shared module
(`master`), so a port maps one upstream module to one unit. When upstream extracts a new shared
module, the matching unit is added or reshaped in the same port.

| Unit                      | Upstream module                                                                                                                                                |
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
| `hover`                   | `utils/popups/interactions/useHover{Trigger,Popup}Interaction.ts`, `safePolygon.ts`                                                                            |
| `focus-scope`             | `utils/popups/focus/FloatingFocusManager.tsx`, `FocusGuard.tsx`, `markOthers.ts`                                                                               |
| `focus-open`              | `utils/popups/interactions/useFocus.ts`, `useOpenInteractionType.ts`                                                                                           |
| `position`                | `utils/popups/positioning/useFloating.ts`, `usePositioner.tsx`, `interactions/useClientPoint.ts`                                                               |
| `popup-base`              | `utils/popups/types.ts` (`PopupInteractionStore`), `utils/popups/tree/`                                                                                        |
| `popup`                   | `utils/popups` (`BasePopupHandle`, the null store)                                                                                                             |
| `list`                    | `utils/popups/interactions/useListNavigation.ts`, `useTypeahead.ts`, `gridNavigation.ts`                                                                       |
| `filter`                  | `filter-dropdown/`, `internals/filter.ts`                                                                                                                      |
| `move`, `text`            | No single module: `move` holds the arrows, the ends and a page that composite and Slider read; the other keys live in each component, text entry in each input |

## The registry

Sohedra UI, the copy-paste registry, styles the primitives. The primitives set no slot marker. A web
registry component sets `data-slot="<component>-<part>"` on each part it renders; a Lynx one adds
the class `slot-<component>-<part>`, since Lynx's style engine never matches attribute selectors.
The registry also owns loading states (`<svelte:boundary pending>`); the primitives ship none.

## Tests

Each behavior is proven once, at the lowest layer that can show it. The primitives use Vitest; the
commands and modes are in [CONTRIBUTING.md § Tests](../../CONTRIBUTING.md#tests).

| Layer | Proves                                                                                                                                                                                                   | Leaves to others                                                                                                       |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Core  | Every decision: defaults, controlled and uncontrolled, refusals (disabled, read-only, cancel), what each fact means, timing through the fake scheduler, rules as tables of input and output              | Anything rendered                                                                                                      |
| Web   | What a user and a screen reader meet: roles, names, ARIA and data attributes, focus, real keys and pointer, the hidden input and `FormData`, server output and hydration, positioning, the part contract | Decision tables; one wiring case per intent, and the cases where the browser adds something (label clicks, form reset) |
| Lynx  | State classes, `accessibility-*` attributes, tap and gesture wiring, layers, the part contract                                                                                                           | Decisions core proves; one wiring case per intent                                                                      |

- **Core** (`tests/`, mirroring `src/`) runs stores in Node on the fake platform
  (`tests/kit/kit-fake-platform.ts`): its scheduler is stepped by hand, and its services throw
  unless the test scripts them. Build a store with one `setup(…)`: `$state` props, `bound(…)` for
  each bindable, the null contexts, and spies for the callbacks. Effects run inside the kit's
  `track(…)`. A file with runes ends `.svelte.test.ts`.
- **Web** runs in Vitest's browser mode, server rendering in Node (`ssr`); tests import the source
  through `#lib`. Render with `vitest-browser-svelte`; find by role and accessible name, a test id
  only for a part with no role; act with `userEvent` (a synthetic event only when no input can make
  it, with a comment saying why); assert with `await expect.element(…)`. Time that is behavior runs
  on fake timers that fake only the clocks, so frames stay real; anything else waits for a state. A
  component should have `<x>.a11y.test.ts`, which runs axe in each state, `<x>.ssr.test.ts`, which
  checks the server output, and `<x>.hydration.test.ts`, which fails on any mismatch warning.
  `tests/index.exports.test.ts` checks every entry's exports from one table. Engines are gated with
  `it.skipIf(…)` and a reason, never by file name.
- **Lynx** runs on a fake Lynx with `svelteLynx()` and `@sohedra/svelte-lynx/testing`, and plays
  Lynx's layout with `fireEvent.layout()`. What only a phone shows (layout, animation, real touches,
  screen readers) is checked on the playground with Lynx Explorer.
- **Shared suites** write a family's cases once, in the family's words; each member runs the suite
  with its own setup, whose type says what the fixture must contain. They live in each platform's
  `tests/conformance/`: the part contract every part runs (`describeConformance`; on the web the
  parts in `FULL_CONTRACT`, one per renderer and setup option, run all of it, and the rest run their
  element, axe, handlers and state attributes), and the checked control, popup, detached triggers,
  field control, list, positioner and viewport suites. Lynx runs its own twin of the part contract,
  with the web's case titles.
- **File names** mirror the source: `<x>-store.svelte.test.ts` and `<x>-rules.test.ts` in core;
  `<x>-<part>.test.ts`, `<x>-<part>.<topic>.test.ts` and `<x>.<topic>.test.ts` on a platform, plus
  `<x>.conformance`, `.a11y`, `.ssr` and `.hydration` tests on the web, and `.exports` for type
  tests; fixtures in one flat `fixtures/` (`<x>-demo.svelte`, `<x>-page.svelte`,
  `<x>-<scenario>.svelte`). Topics are a closed list in `scripts/primitives-tests.ts`, which also
  checks that each component has its kinds of test and lists the kinds it should add
  (`node scripts/primitives-tests.ts --list`); a missing one is listed under `coverage` in the
  package's `exemptions.json` with a reason or `todo:`.
- **A test file** starts with a comment that says what it covers, then `describe("<X>.<Part>")` ›
  `describe("<prop or situation>")` › `it("<sentence>")`: plain present-tense titles of what the
  user or the store sees, one behavior per test. Helpers go in `tests/kit/kit-<idea>.ts` once three
  components need them.
- **Break it on purpose.** For each key behavior of a new or changed component (a role, a key, a
  refusal, a label link, a focus return, the submitted value), break it in the source, check that a
  test fails, and restore the file. Say in the pull request how many breaks the tests caught.
