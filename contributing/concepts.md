# Rules

A rule is how one flow or one unit does its job, wherever the job appears: opening a popup, holding
a value a user can bind, mounting a part while it animates out. Each rule has one way to do its job.
Before you write code that does one of these jobs, use that way and start from its twin. A change
that settles a rule adds its row here, converts every place that does the job another way, and adds
the check where a script can see the other ways. The words are in [glossary.md](glossary.md), and
the flows and units in [architecture.md](architecture.md#the-ten-flows).

Paths are under `packages/`. "Review only" means no script can see the other ways yet: a reviewer
checks them. The details of each rule follow the tables.

## By flow

Flows F2 (a fact), F8 (a frame), F9 (a move) and F10 (an announcement) get their rules as the units
that carry them convert: `scroll` and `text` for pushed facts, `gesture` for frames, `move` for
moves. Until then, F8 follows [code.md](code.md) § Performance, and key names stay in the rules of
`collection`, `list` and three components; `composite` and Slider read moves.

### F1 intent: a user's change

| Rule                     | Job                                                                     | The one way                                                            | Twin                                                           | Check                                                     |
| ------------------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------- |
| Controlled values        | Hold a value a user binds or defaults; its callback can refuse a change | `Controllable` with the `Bound` from the store's deps                  | `primitives-core/src/components/switch/switch-store.svelte.ts` | Review only                                               |
| Disabled and interactive | Know whether a control takes user input                                 | Its store's `disabled` and `interactive` deriveds; intents refuse      | `primitives-core/src/components/switch/switch-store.svelte.ts` | `scripts/primitives-concepts.ts`: combines, `interactive` |
| User changes             | Announce a control's accepted user changes on its native inputs         | A `UserChanges` the store owns; the web's native-input mirror reads it | `primitives-core/src/components/slider/slider-store.svelte.ts` | Review only                                               |

### F3 effect: core asks the platform to act

| Rule  | Job                                                                                                | The one way                                                                                                                                             | Twin                                                         | Check                                              |
| ----- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------- |
| Focus | Decide where focus goes when a popup opens, where it returns when it closes, and when it stays put | The rules in `focus-return-rules.ts` over what the platform measures; the platform keeps the listeners, the timing, the guards, the trap and `.focus()` | `primitives-core/src/foundation/focus/focus-return-rules.ts` | `scripts/primitives-concepts.ts`: reason decisions |

### F4 membership: a child joins its parent

| Rule                       | Job                                           | The one way                                                                                                                      | Twin                                                           | Check                                                                                  |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| A child joining its parent | Let a parent read the children rendered in it | From the child's `connect()`: an id through a `ClaimSlot`, an ordered member through `CollectionItem`, the rest `register(view)` | `primitives-core/src/components/drawer/drawer-stack.svelte.ts` | `scripts/primitives-concepts.ts`: pushes undone, handler names, id slots, blocks built |

### F5 reaction: a store follows a changing input

| Rule                 | Job                                                                 | The one way                                                                                     | Twin                                                             | Check                                                             |
| -------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------- |
| Store lifetime       | Start a store's effects once its part initialises                   | One `connect()` without arguments; late inputs are deps, the order observer is the `Platform`'s | `primitives-core/src/components/drawer/drawer-stack.svelte.ts`   | `scripts/primitives-concepts.ts`: lifetime entry points           |
| Reactivity: tracking | Keep a reaction from depending on what it only reads once or writes | The reaction wraps the call it makes in `untrack`; intents stay plain                           | `primitives-core/src/components/tabs/tabs-panel-store.svelte.ts` | `scripts/primitives-tracking.ts`: constructors, `watch` callbacks |

### F6 notification: one tells many

| Rule                          | Job                                                                     | The one way                                            | Twin                                                      | Check                                           |
| ----------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- | ----------------------------------------------- |
| Notifications between objects | Tell other objects of an event: an open change, a close, a manager call | An `Emitter` the sender owns; `on` returns the removal | `primitives-core/src/foundation/kernel/kernel-emitter.ts` | `scripts/primitives-concepts.ts`: listener sets |

### F7 transition: mounting and exiting

| Rule     | Job                                                        | The one way                                  | Twin                                                                 | Check                                       |
| -------- | ---------------------------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------- |
| Presence | Know whether a part is mounted and where its transition is | A `Presence` the store owns, over its `open` | `primitives-core/src/foundation/indicator/indicator-store.svelte.ts` | `scripts/primitives-concepts.ts`: exit wait |

### F9 move: an input becomes a move

| Rule       | Job                                                  | The one way                                                                                                         | Twin                                                           | Check       |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ----------- |
| Press keys | Decide which keys press a button, and in which phase | The platform's key map names the key (`readPressKey`); core's `pressesOnKey` decides, in the platform's `useButton` | `primitives-opentui/src/foundation/button/button-semantics.ts` | Review only |

## By unit

### Parts: what every part and store does

| Rule           | Job                                           | The one way                                                             | Twin                                                                              | Check                                                           |
| -------------- | --------------------------------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Parts          | Render one public piece of a component        | One `.svelte` file that renders one `Part`                              | `primitives-web/src/components/switch/switch-thumb.svelte`                        | `scripts/primitives-layout.ts` and others                       |
| Store state    | Hold what a store's parts read                | `$derived` over the inputs; a fixed value is a plain one                | `primitives-core/src/components/switch/switch-store.svelte.ts`                    | `scripts/primitives-concepts.ts`: literals                      |
| A part's state | What a part's styling hooks and children read | its store's `state`, `<part>State`, `<part>State(other)` or a core rule | `primitives-core/src/components/select/select-store.svelte.ts`                    | `scripts/primitives-concepts.ts`: part state                    |
| Contexts       | Hand a part what it sits in                   | `defineContext` on the platform; a fallback where it has one            | `primitives-web/src/foundation/form/form-context.ts`                              | `scripts/primitives-concepts.ts`: context defaults, casts       |
| Listeners      | Hear an event outside the part's element      | `on` from `svelte/events`; native only with a comment saying why        | `primitives-web/src/components/navigation-menu/navigation-menu-positioner.svelte` | `scripts/primitives-concepts.ts`: native listeners, `flushSync` |

### `popup`, `dismiss` and `hover`

| Rule            | Job                                                         | The one way                                               | Twin                                                               | Check                                            |
| --------------- | ----------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------ |
| Popup kinds     | Open and close a popup with the interactions its kind has   | The kind's store owns a `PopupStore` built from its row   | `primitives-core/src/components/popover/popover-store.svelte.ts`   | `scripts/primitives-concepts.ts`: extends, casts |
| The open record | Know what a popup knows about its current or last opening   | The `PopupOpenRecord` its `PopupStore` owns, kept private | `primitives-core/src/foundation/popup/popup-open-record.svelte.ts` | Review only                                      |
| Dismissal       | Close a popup on Escape, a trigger press or a press outside | The `Dismissal` its `PopupStore` owns                     | `primitives-core/src/components/dialog/dialog-store.svelte.ts`     | `scripts/primitives-concepts.ts`: bubbles        |
| Hover           | Open and close a popup by hovering                          | The `HoverOpening` its `PopupStore` owns                  | `primitives-web/src/foundation/hover/hover-trigger.svelte.ts`      | Review only                                      |

### `position`

| Rule        | Job                                                            | The one way                                                                                                                                  | Twin                                                              | Check                                              |
| ----------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------- |
| Positioning | Place a popup against its anchor with the defaults of its kind | The web's `AnchoredPositioner`; a kind's defaults come from its row (`side`, `placement`); its public props extend `AnchoredPositionerProps` | `primitives-web/src/components/popover/popover-positioner.svelte` | `scripts/primitives-concepts.ts`: positioner props |

### `composite` and `list`

| Rule                | Job                                                            | The one way                                                                                                                                                         | Twin                                                            | Check                                                 |
| ------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| Keyboard navigation | Move a highlight through a list of items                       | `RovingFocus` for a composite's tab stop, `ListNavigation` for a list in a popup; both own or read an `OrderedItems`                                                | `primitives-core/src/foundation/list/list-navigation.svelte.ts` | Review only                                           |
| List popups         | Open a list in a popup from its trigger and render its listbox | The list job: `listPressOpen` in core; `useListTriggerPress`, `listboxProps` and `useListHiddenInput` on the web; the position job's `DROPDOWN_COLLISION_AVOIDANCE` | `primitives-web/src/components/select/select-trigger.svelte`    | `scripts/primitives-concepts.ts`: listbox, list press |

### `form`

| Rule           | Job                                                                                                                                     | The one way                                                                                                                                                              | Twin                                                                  | Check                                                        |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------ |
| Value controls | Join a control that holds a value to its field: the element a form focuses, and the native input that holds validity and the form reset | Two halves: `attachFocusTarget(link, holder)` and `useFieldNativeInput(view, mirror)`; a part sharing the field's focused state holds it with its own store as the token | `primitives-web/src/components/number-field/number-field-root.svelte` | `scripts/primitives-concepts.ts`: native input, focus holder |

## The rules

### Controlled values

- An intent writes the value with its change details; the change callback runs first and can cancel.
  Nobody hand-writes `value`, `defaultValue` and `onValueChange` handling.

### Disabled and interactive

- A control's store derives `disabled`: its own prop `||` the `disabled` of each part it sits in
  (its group, item, toolbar, Field). A part that adds its own `disabled` to its parent's has a store
  for it (`CollapsibleTriggerStore`, `SliderThumbStore`).
- The one exception is Collapsible.Trigger: its own `disabled`, when set, replaces its root's
  (`??`), so `disabled={false}` enables it under a disabled root. Accordion.Trigger and
  Tooltip.Trigger add theirs (`||`).
- A Field's `disabled` includes its Fieldset's. Every control that joins a Field reads the Fieldset
  too, so a disabled Fieldset disables it outside a Field: `field || fieldset || own`, the Fieldset
  a `fieldset` dep (`NULL_FIELDSET` outside one). A Radio reads it through its RadioGroup.
- A control with `readOnly` derives `interactive = $derived(!this.disabled && !this.readOnly)`, and
  each intent that takes a user's change refuses when it is false. Parts and wiring read the two
  fields and never combine them.
- The check fails on two `disabled` or `readOnly` values combined with `||` or `??` outside core,
  and on a `get interactive()` or a `disabled || readOnly` anywhere.

### User changes

- A value control's store owns a `UserChanges` and records each accepted user change (with the
  inputs it moved, where it has several); a control whose changes commit (Slider) also commits.
- On the web, the native-input half's mirror (`useFieldNativeInput`) fires `input` and `change` on
  the native input; nothing else counts user changes.

### Focus

- The rules in `primitives-core/src/foundation/focus/focus-return-rules.ts` decide, from facts the
  platform passes: what a focus option chooses (`focusChoice`), the element focused on open
  (`initialFocusTarget`), the element remembered before it (`focusedBeforeOpen`), the input that
  closed the popup (`closeInputType`), the open changes that skip the return
  (`suppressesReturnFocus`), the return target (`returnFocusTarget`), whether focus returns
  (`returnsFocus`), and the history fallback for a hidden target (`returnsToHistory`).
- Focus that moved elsewhere after the open stays there: `focusMovedAway` is the one test, for
  popups and for NavigationMenu's return to its trigger.
- The web's focus manager (`primitives-web/src/foundation/focus/focus-manager.svelte.ts`) measures
  (what is tabbable, connected, visible or focused, what kind of event closed the popup), applies
  the outcome, and keeps the guards and the modal trap. A close that moves focus itself (a guard or
  a focus-out) records it there; the rule reads it as `suppressed`.
- A kind's own reasons for no return stay in its rules, such as NavigationMenu's
  `returnsFocusAfter`.
- The check fails on a change's `reason` compared in a platform package: pass it to a core rule.

### A child joining its parent

- A child joins its parent from its own `connect()`, once, and gets a release back. There are three
  ways, by what joins:
  - an id: a `ClaimSlot` (a `ClaimedValue`) the part claims (a label's id through its labelable's
    `labelClaim`, a child checkbox's `renderedId`);
  - an ordered member: a `CollectionItem`;
  - anything else: `register(view)`, which the parent keeps in a kernel `RegisteredViews` and
    derives its counts, heights and flags from (a Dialog's nested counts, a Drawer's stack, a parent
    checkbox's children, a Field's control).
- A child never writes its parent's state from an effect, and never takes back in a cleanup what it
  wrote. An event-ordered fact, such as which opening a nested dialog opened in, is a value the
  child records in its own state and its view exposes.
- A value written every frame (a swipe's progress) stays a call into the parent's `FrameChannel`.
- Switch, Checkbox and Radio own a `CheckedControl` for their field link, control id and labels.
- A core building block (a `ClaimedValue`, a `LabelableControlId`) is built by the store it belongs
  to, never by a part.
- Intents are named for the change they propose, never like a handler (`on…Change`).
- The check fails, in core, on a member named `on…`, on an effect cleanup that calls another object
  with a fixed value or `this`, and on an id slot written by hand (`string | null | undefined`
  state); outside core, on a building block built in a part.

### Store lifetime

- A store's constructor is pure; its part calls `connect()` once, which starts its effects and the
  `connect()` of what it owns (an `OrderedItems`, a `ListNavigation`, a `RovingFocus`).
- An input that arrives from the platform (how focus moves, whether focus is inside a list, a
  dialog's view) is a dep given at construction. The order observer is `Platform.order.observe`, an
  optional member: a platform without it keeps registration order.
- A child that joins a parent registers from its own store's `connect()` and keeps the release
  (`TooltipTriggerStore` joining its delay group).
- The check fails, in core, on a class member named `connect…` and on a `connect` that takes an
  argument.

### Reactivity: tracking

- A read is a dependency only while a reaction runs: a `$derived`, an `$effect`, a template
  expression, an attachment, and what they call synchronously. The reaction that calls an intent
  wraps the call, reading first what should re-run it (Tabs.Panel's registration).
- A `watch` callback already runs untracked; so do component setup, teardowns, the handlers Svelte
  attaches, and promise, timer and frame callbacks. None of them needs `untrack`.
- Building blocks called from anywhere (`Controllable`, `Presence`, collections, `attachRef`), our
  own listeners for events a reaction fires synchronously, and a public call a user's effect may
  make (a Root's `close()`, the toast manager) keep their own `untrack`, each saying why.
- The check fails on an `untrack(` directly in a constructor body unless a comment above it starts
  with "Untracked:" (a store built inside a `$derived`), and on an `untrack(` or a
  `getAbortSignal()` in a `watch` callback. An intent's `untrack` is for review: it names its
  caller.

### Notifications between objects

- The sender owns an `Emitter` typed by its events and emits each one. A listener keeps what `on`
  returns and calls it to stop: an effect returns it, a teardown calls it. There is no `off`.
- `FrameChannel` (`primitives-core/src/foundation/gesture/gesture-frame-channel.ts`) is not a
  notification: it carries one value per frame to whoever reads it.
- The check fails on a set of functions outside those two files: an inline function type (`Set<(`)
  or one whose name ends in `Listener`, `Callback` or `Handler`. A store never listens to its own
  emitter: it calls the step itself, as `PopupStore.announce` tells its dismissal of a close.

### Presence

- On the web, `attachPresenceExit`
  (`primitives-web/src/foundation/presence/presence-exit.svelte.ts`) or `usePopupUnmount` waits for
  the exit animations. A popup whose animations run on another element than its popup gives
  `usePopupUnmount` that `element` (NavigationMenu's Viewport). Toast waits on its own: its trigger
  is list data, not a `Presence`.
- A part that animates in when open on the first render passes `animateInitialOpen` in the
  presence's deps (`PopupStoreDeps.animateInitialOpen` for a popup).
- The check fails on a `waitForAnimations` that unmounts or completes outside those two.

### Parts

- The script keeps its numbered sections, the state comes from core, and each handler calls one
  intent. `switch-root.svelte` is the twin for a part with wiring.
- Checks: `scripts/primitives-layout.ts` (sections, names), `scripts/styling-hooks.ts`,
  `scripts/primitives-tests.ts`.

### Store state

- A value that follows the inputs is a `$derived`; a value that never changes is a plain field or a
  constant. The check fails on a `$derived` of a literal, in any form (`$derived<T>(…)`,
  `$derived.by(() => …)` with a typed arrow, parentheses or a block that returns it).

### A part's state

- Core computes every part's state; a part reads one value and builds nothing. In order of
  preference: the part's own store's `state` (`thumb.state`), its parent store's `<part>State`
  derived (`root.linkState`), a store method taking the other store when the part reads two
  (`select.popupState(positioner)`), or a core rule over store states
  (`radioIndicatorState(radio.state, indicator.transitionStatus)`).
- A part whose state is only its own props (`{ orientation }`, `{ disabled }`) writes that literal;
  a part with no state uses a constant.
- The check fails on a default or a condition inside `state={…}` and on a `…State = $derived({…})`
  literal in a part that reads a store.

### Contexts

- A context the platform defines with `defineContext` holds what its readers need: a store, a
  narrower `…View`, or a plain id (a popup node's). Core never reads one.
- A context that has a value outside any provider is defined with it:
  `defineContext(provider, { fallback })` (a null field, the `ltr` direction, the default delay
  group), and a part that may sit outside reads `current()`. `getOr(null)` stays for an optional
  parent; no part writes a default where it reads.
- A store with a value generic publishes a `…View` it implements, typed without the value
  (`AccordionRootView`, `RadioGroupView`, `ToggleGroupView`), and its context holds that. Core deps
  that come from a context are required: the part passes the context's fallback.
- The check fails on `getOr(` with anything but `null`, and on a `…Context.set(` whose argument is
  cast with `as unknown as`.

### Listeners

- A wiring listens outside its element with `on` from `svelte/events`, in an effect or an
  attachment, and returns the removal `on` gives.
- `addEventListener` stays only where `on` is unsafe or has no part, with a comment within the 12
  lines above that says why and names it native: pointer, touch and wheel listeners that must be
  live at once, non-capture listeners on an element a portal renders outside the app root, and
  targets that are no element (an `AbortSignal`, a `CloseWatcher`).
- A `flushSync` has a comment within the 3 lines above saying why the update can't wait.
- The check fails on an `addEventListener` without such a comment and on a bare `flushSync`.

### Popup kinds

- The kind's store builds its `PopupStore` in its constructor with the kind's behavior row (its own
  `components/<name>/<name>-behavior.ts`, typed by `PopupBehavior`), `hooks` for its steps of the
  pipeline and `answers`, plain functions for what follows its live state.
- A fixed answer is a row field, never a constant or a check of the kind's name.
- No store extends `PopupStore`. The check fails on a class in core that extends another, except a
  `…Handle` class in its handle file.
- No `as unknown as` in popup code: the check covers the popup kinds' folders (one per row, and the
  folders built on one, such as AlertDialog) and the jobs a popup owns (`popup`, `dismiss`, `hover`,
  `focus`, `position`, `portal`). Give the value a type that fits, such as the pipeline's own
  details type.

### The open record

- It holds the reason of the last change, the open method, the open event and its type, the stored
  instant type, whether a close waits for `unmount()`, the open value the store has heard of, the
  one the last request asked for (`requested`: a close while both are closed is dropped), and the
  open session a late `preventUnmountOnClose()` belongs to.
- The pipeline (`PopupOpenPipeline`, which `PopupStore` owns) tells it each step: `accept`, `hear`,
  `follow` (an `open` the app changed alone drops the request), `announce`, `opened`, `closed`,
  `unmounted`, `preventUnmountFrom`, and the steps of a move to another trigger (`triggerChanged`,
  reported by `ActiveTrigger`). The record decides what each step keeps and what it clears.
- Parts and wiring write through `PopupStore`'s intents (`setOpenMethod`, `setInstantType`,
  `forgetOpenEvent`) and read its getters (`openChangeReason`, `openMethod`, `openEvent`,
  `openEventType`, `storedInstantType`, `preventUnmountingOnClose`, `heardOpen`), and the
  `instantType` and `awaitingUnmount` it derives from the record.
- A new fact about an opening goes in the record. Nothing else holds a `Bound` into it.

### Dismissal

- A kind gives `dismissProps` in its `answers`; open popups stack in
  `primitives-core/src/foundation/dismiss/dismiss-layers.ts`.
- On the web, `usePopupRoot` and `usePopupElement` hand it what happened.
- Whether Escape and outside presses inside the popup also reach its ancestors is the kind's
  `dismissBubbles` answer; `PopupStore` derives it (`normalizeBubbles`), and the tree and the
  dismissal read it. The check fails on `dismissBubbles` written as a fixed object.

### Hover

- `PopupStore` owns a `HoverOpening` when the kind's row has `hover`.
- The trigger's and the popup's sides are `TriggerHover` and `PopupHover`, which `useHoverTrigger`
  and `useHoverPopup` build. The Tooltip (`primitives-web/src/components/tooltip/`) is the twin for
  a whole hover popup.

### Positioning

- An anchored popup's Positioner part renders `AnchoredPositioner`
  (`primitives-web/src/foundation/position/position-anchored-positioner.svelte`). It reads the
  kind's defaults from its behavior row: `side`, and `placement` for an `align`,
  `collisionAvoidance` or `positionMethod` that differs from every popup's. A part passes no
  default.
- The part's props type extends `AnchoredPositionerProps<State>`
  (`primitives-web/src/foundation/position/position-types.ts`) and declares again only a member
  whose default differs, with its own `@default` (Tooltip's `side`).
- Lazy flipping (`lazyFlip` on `usePositioner`) keeps a flipped placement while the popup is
  mounted: core's `requestedPlacement` and `keepsPlacement` decide it.
- Select, NavigationMenu and Toast keep their own Positioner parts (Select aligns its item with the
  trigger, NavigationMenu shifts within the layout viewport, Toast positions against its own
  anchor); they place with `usePositioner` too, and their props still extend the shared type.
- The check fails on a placement prop such as `sideOffset` declared in a component's props whose
  interface doesn't extend a Positioner's props.

### Keyboard navigation

- A composite widget (Toolbar, Tabs.List, ToggleGroup, RadioGroup, NavigationMenu's lists) owns a
  `RovingFocus`; its items register `CompositeItemFacts` (or none) through `CompositeRootContext`.
  Each of them, Tabs.List included, also sets the button unit's `InCompositeContext`, so buttons
  inside know they are composite items.
- A list in a popup (Select) owns one `ListNavigation`: its intents and its lifetime are one class,
  given the platform's `ListFocus` in its deps. Its props carry the options a menu needs
  (orientation, direction, `loop`, a nested list and its parent's orientation, `closeOnTab`,
  `openOnArrowKeyDown`); the key rules they read are the collection's (`isMainAxisKey`,
  `stepIndex`).
- A roving tab stop tells the platform which item to reveal through its `events` emitter.

### List popups

- A press on the trigger asks core's `listPressOpen` for the open state; on the web,
  `useListTriggerPress` opens on `mousedown` (on `click` without a pointer) and closes what a press
  opened on a release outside the trigger and the popup. Its `press` props go in only while the
  trigger is enabled.
- The element holding the items takes `listboxProps`: role, ARIA, id, the scrolling style while
  aligned and the class that hides its native scrollbar, which the kernel's
  `attachDisableScrollbarStyle` puts in place. The store decides when each element hides it.
- None of these name Select: Combobox and Menu take them as they move in.
- The check fails on a `role` of `listbox` or an `isMouseWithinBounds(` in a part.

### Value controls

- The focus-target half, `attachFocusTarget(link, holder)`
  (`primitives-web/src/foundation/form/form-focus-target.ts`), goes on the element a form focuses:
  the visible input, the trigger, a slider's range input. It holds the field's focused state for
  `holder` while focused and enabled. `holder` is the control's `FieldControlLink`, or the store of
  a part that shares it (`SliderThumbStore`, `OTPFieldInputStore`): `link.focus(holder)` and
  `link.releaseFocus(holder)` are the only way to the field's focused state.
- The native-input half, `useFieldNativeInput(view, mirror)`
  (`primitives-web/src/foundation/form/form-native-input.svelte.ts`), goes on the input that holds
  the field's native validity: it registers it with the field, follows a native form reset and ends
  the merge chain with the field's ARIA (`after`). A `mirror` input (a hidden input, a thumb's range
  input) also shows the store's value, announces the user's changes, and passes a value set from
  outside to the member's `set`, then shows the store's value again.
- Field.Control's one element is both halves (`useFieldValueControl`). NumberField, OTPField, Slider
  and the list hidden input put them on two elements.
- The check fails on `onFormReset`, `attachFieldInput`, `attachUserChanges` or `isUserChangeEvent`
  called outside the form job, and on a `field.focus(` or `field.blur(` outside `FieldControlLink`.
