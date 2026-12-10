# Primitives recipes

What several components do the same way is written once: a shared wiring, a shared part or a core
building block, which every member calls. A component that joins a family uses its recipe; what
differs between members is passed by name. A recipe is confirmed by its first two members: one that
doesn't fit keeps its own code and goes under [Exceptions](#exceptions), with the reason.

"Exists" names where the recipe lives today. "Planned" ones are written with their family's first
member. Paths are under each package's `src/foundation/`.

## The default: a thin part

Most parts read a context and render. They need no wiring and no handler:

```svelte
<script lang="ts">
  // 1. Props
  let { ref = $bindable(null), ...rest }: SwitchThumbProps = $props();

  // 2. Store and context
  const sw = SwitchRootContext.get();
</script>

<Part tag="span" bind:ref state={sw.state} attrs={switchAttributes} user={rest} />
```

Indicators without an exit animation, tracks, values, icons, separators, groups without a label and
most containers are this.

## Popups

| Recipe          | What it does                                                                                                                                                                                 | Shape                                                                                                                                                                                                                     | Status                                           |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Popup root      | Joins the tree of nested popups or starts one, unmounts after the exit animations, hears Escape and outside presses; a kind with a handle attaches to it with `connectHandle` in `connect()` | `usePopupRootDeps(defaultPopupId)` spread into the store's `deps`, then `usePopupRoot(store.popup)`. The Root exports `close()` and `unmount()`, one line each                                                            | Exists: web `popup/popup-root.ts`                |
| Popup trigger   | Finds the trigger's popup (its handle's store, else its root's), registers the element, forwards its data while it owns the popup, wires the interactions its kind has                       | `usePopupTrigger(root, () => ({ handle, id, disabled, data, hover }), { part })` returns the kind's store as `store`; its state from `new PopupTriggerStore(() => ({ popup, id, disabled }))`; the press stays one intent | Exists: web `popup/popup-trigger.svelte.ts`      |
| Popup element   | Hands the element to the store, reports a finished opening after the enter animations, hears Escape and presses inside, keeps a hovered popup open, manages focus                            | `usePopupElement(store.popup, () => options)`; the part passes what only it knows (`initialFocus`, `finalFocus`)                                                                                                          | Exists: web `popup/popup-element.svelte.ts`      |
| Portal          | Renders the popup's subtree in another container, with or without focus managed across the move                                                                                              | The shared part `PopupPortal`, on `useFocusPortal` (`managesFocus={false}`: `usePortalMove`); its state from `PopupPortalStore`                                                                                           | Exists: web `portal/portal-popup.svelte`         |
| Positioner      | Places the popup against its anchor and publishes the position; the popup's node in the tree, a modal's scroll lock, the move to another trigger                                             | The shared part `AnchoredPositioner`, on `usePositioner` and core's `PositionerStore`                                                                                                                                     | Exists: web `position/`, core `position/`        |
| Arrow, Viewport | The arrow placed by its Positioner; the viewport that shows outgoing and incoming content                                                                                                    | The shared parts `AnchoredArrow` and `AnchoredViewport`; each wrapper hands over its state (`positioner.arrowState`)                                                                                                      | Exists: web `position/`                          |
| Backdrop        | The element behind a popup                                                                                                                                                                   | The shared part `PopupBackdrop`; what differs (a pass-through style while opened by hover) by name                                                                                                                        | Exists: web `popup/popup-backdrop.svelte`        |
| Close           | A button that closes the popup it is in                                                                                                                                                      | `useButton` and one intent; core's `useClosePart(popup)` counts it, since a modal popup traps focus only with a Close inside                                                                                              | Exists: core `popup/popup-close-parts.svelte.ts` |
| Handles         | The object for detached triggers and calls from outside                                                                                                                                      | One handle base in core; each `<x>-handle.ts` names its store class and public type. Its store sits behind symbol keys                                                                                                    | Exists: core `popup/popup-handle.svelte.ts`      |

- Which interactions a trigger and a popup element have (hover, opening on focus, recording the open
  method, focus guards) is a fixed answer per kind of popup, read from the kind's behavior row
  (`components/<name>/<name>-behavior.ts` in core), not a list of `use…` calls in each part. A
  popup's inner wirings take the one `PopupView`.
- A kind's store owns its popup: it declares `readonly popup` and assigns it in its constructor,
  `this.popup = new PopupStore(props, { ...deps, kind, hooks, answers, applyTriggerData })`. Parts
  and the shared wiring read shared state from `store.popup` and the kind's own state from the
  store; a handle reads `store.popup` too.
- `PopupStore` derives the kind's other fixed answers from its row: whether its Popup manages focus,
  its default initial focus, its Positioner's `inert` and pointer rules while closed, hover's
  answers, a trigger's focus guards, the instant type an accepted change sets (`instantType`),
  closing with no event when its active trigger goes (`lostTrigger`), dropping the payload of an
  opening no trigger owns (`payloadWithoutTrigger`), keeping the open method after a close
  (`openMethod: "kept"`), and placing the popup itself where there is no Positioner (`placedBy`). A
  kind passes only the answers that follow its live state, each a plain function in `answers` that
  `PopupStore` caches, its steps of the pipeline in `hooks`, and adds a row or a row field for a new
  fixed answer instead of a constant, a method or a check of its own name.
- **Members:** Popover, Select, Tooltip, PreviewCard, NavigationMenu, Dialog, AlertDialog and Drawer
  now; Menu and Combobox (and Autocomplete) as they move in.
- **Differs, by name:** Tooltip joins no popup tree (`tree: "none"`) and PreviewCard joins one only
  inside another card (`"own"` otherwise); Tooltip and PreviewCard take no focus, so their Portals
  only move their element; each component's store gives the state its Positioner and Viewport
  render, which it hands to `AnchoredPositioner` and `AnchoredViewport` (`state`); NavigationMenu
  joins only when nested and holds its dismissal in its List; Menu, Combobox and Dialog pass their
  own outside press test. A Positioner's default anchor, side and collision rules, and its extra
  state fields. AlertDialog and Drawer are Dialog's store with another variant (`variant` in the
  deps; Drawer has its own row) and hand out Dialog's own parts for the parts they share; a dialog
  has no Positioner, so its Root locks the page scroll (`usePageScrollLock`) and its Portal renders
  a modal's internal backdrop (`before`).

## Ids, buttons and controls

| Recipe                                  | What it does                                                                                                                                                | Shape                                                                                                                                                                                                                                                                                          | Status                                                                                    |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| A part whose id another element names   | A Title, Description, Label, GroupLabel, Legend or Error gives its id to its owner while its element is in the document, and from the server render on      | `useClaimedId(owner.titleId, () => ({ id }), { defaultId })` returns `{ props }`, the claim inside; the owner's `ClaimedValue` reserves the default id                                                                                                                                         | Exists: web `kernel/kernel-claim.svelte.ts`, core `kernel/kernel-claimed-value.svelte.ts` |
| Pressable parts                         | Button semantics: keys, focus, disabled, a native or a non-native button                                                                                    | `useButton(() => ({ disabled, native, composite, focusableWhenDisabled }))` returns `{ after }`                                                                                                                                                                                                | Exists: web `button/button-semantics.ts`                                                  |
| Checked control                         | A control whose value is a checked state: its place in a Field, labels, hidden input and its round trip, press forwarding, focus and blur, button semantics | `useCheckedControl(store, () => ({ type, rootId, native, form, name, value, uncheckedValue, inputRef }))` returns `{ id, props, after, hidden, unchecked, input }`                                                                                                                             | Exists: web `form/form-checked-control.ts`                                                |
| Indicator with an exit animation        | An indicator that animates out before it unmounts                                                                                                           | One `IndicatorStore` in core, one shared part each member renders with its own state                                                                                                                                                                                                           | Exists: core `indicator/`, web `indicator/indicator-presence.svelte`                      |
| A control that holds a value in a Field | Registration with the Field, the native reset, its label, its focus state, the text its element shows (typed or set from outside), blur and Enter           | `useFieldValueControl(store)` returns `{ id, props, after }`, from `attachFocusTarget(link, holder)` and `useFieldNativeInput(view, mirror)`                                                                                                                                                   | Exists: web `form/form-value-control.svelte.ts`                                           |
| List popup                              | The hidden inputs, items and trigger of a list in a popup                                                                                                   | `useListHiddenInput(store, () => ({ form, autoComplete, inputRef }))`, `useListItem(list, () => ({ label }), { entry })`, `useListNavigationTrigger(store)`, `useListNavigationPopup(store)`, `useListTriggerPress(view)` and `listboxProps(view)`; the item's decisions in its own core store | Exists: web `list/`, core `list/`                                                         |
| Collections, composites                 | Item order, roving focus                                                                                                                                    | `useCollectionItem`, `useRovingFocusRoot(roving)`, `useRovingFocusItem({ roving, entry })` with the item's `CollectionItem` in its core store                                                                                                                                                  | Roving focus exists for RadioGroup, Toolbar and ToggleGroup (web and core `composite/`)   |
| Disclosure                              | A trigger that opens and closes a panel, and the panel's size and motion                                                                                    | Core's `CollapsibleStore` and `CollapsiblePanelStore`; on the web `useCollapsibleToggle(collapsible, () => ({ disabled, native }))` and `useCollapsiblePanelMotion(panel, () => ({ style }), { sizeVariables })`                                                                               | Exists: core and web `components/collapsible/` (Collapsible, and each Accordion item)     |

- **Checked control members:** Switch, Checkbox and Radio. Their stores stay separate and hold what
  the control's labels and ids need (`id`, `labelledBy`, `label`, the input id). What blur does is
  each store's intent; Checkbox keeps Enter submitting the form, `indeterminate` and the parent
  checkbox, Radio its roving item and selecting itself on an arrow key's focus. What differs is
  passed by name: the input's name, a group's field link (`inputOwner`), a radio's `readonly` input
  without the field's ARIA (`inputValidation: false`) and `skipsPrevented`.
- **Indicator members:** Select.ItemIndicator, Checkbox.Indicator, Radio.Indicator and
  PasswordField.ToggleIndicator. A list item's is decorative and leaves at once; a control's waits
  for its exit (`waitsForExit`). The password toggle's is hidden from assistive technology with no
  content of its own (`ariaHidden`), since the toggle announces its pressed state.
- **Roving focus members:** RadioGroup, Toolbar and ToggleGroup (outside a toolbar; inside one its
  toggles are the toolbar's items). Toolbar and ToggleGroup set `CompositeRootContext`, which their
  items read; a button inside one is composite (`useButton` reads it). What differs is passed by
  name: one orientation, wrapping off, Home and End, the skipped indices (Toolbar's items disabled
  and not focusable when disabled). Still to come: a grid, a controlled highlight, focus on hover
  and nested composites, with the first of Tabs and Menubar that needs each.
- **The native input round trip,** for every control with a native or hidden input. Form libraries,
  password managers, extensions and agents see the form only through its inputs, so the input
  behaves as a native one both ways:
  - A user's change updates the input and fires bubbling `input` then `change` on it, once. A
    checked control gets them from the browser's own click on its hidden input; a member whose
    hidden input is never clicked (the list hidden inputs; Slider's range inputs, which take keys
    and pointer drags through the store) dispatches them itself after an accepted change. A change
    the store refuses or the app cancels fires neither, and a value the app sets fires nothing, as a
    script's set on a native input does.
  - A value set from outside (autofill, a script setting `checked` or `value`, then `input` or
    `change`) goes to the store's intent for it (`inputChecked`, the value control's `input`), with
    the store's refusals: a disabled control, a read-only checked control, a canceled change. The
    wiring sets the input back to the store's value when the intent returns `false`.
  - The control's own change coming back is no change: the intent takes its current state or text as
    none, and the checked control skips the `input` and `change` of a click it already took.
  - A property set with no event can't be seen and isn't intercepted.
  - The server renders what the browser would submit and validate: `name`, `value`, `checked`,
    `required`, `disabled`, `form` and the native constraints. A spread `<input>` also gives
    `defaultChecked` or `defaultValue`, or hydration drops the server's default (see
    [pitfalls.md](pitfalls.md)).
- **Pressable parts members:** Button (`focusableWhenDisabled` and `nativeButton` its props),
  Toggle, Toolbar.Button, PasswordField.Toggle, and the Close parts and triggers of the popups.
  Toolbar.Input takes only the disabled half (`focusableWhenDisabledProps`). Button's state is
  `{ disabled }`, made in its script.
- **Providers** (DirectionProvider, CSPProvider) render no element: each sets a kernel context
  (`DirectionContext`, `CSPContext`) whose fallback (`ltr`, no nonce) the parts read outside one
  with `current()`. A part that renders an inline `<style>` or `<script>` takes the CSP settings'
  nonce and leaves the style out when they disable style elements: ScrollArea.Root and Select's list
  place the style that hides a native scrollbar, PasswordField.Input the one that hides the
  browser's own reveal button (`attachPlacedStyle`).
- **List popup members:** Select now; Combobox (and Autocomplete) as it moves in. Select.Positioner
  doesn't render the shared `AnchoredPositioner`: while its selected item is aligned with the
  trigger, its Popup places it and its side reads `none`.
- **Claimed id members:** Popover's Title and Description, Field's Label, Description and Error,
  Fieldset's Legend, Select's GroupLabel, and the Labels of Meter, Progress and Slider now; the
  Labels of the list families. Slider's Label reserves nothing (it names the thumbs only once it
  mounts) and claims the labelable's label slot with the slider's. An Error claims its id only while
  it shows (`claimed`); a Description or an Error claims a message slot, the first of each the
  labelable's reserved one. The owner builds its slot with
  `new ClaimedValue({ reserved, expected })` and connects it: `expected` says whether it names the
  part before one renders (one rendered inside the named element: `() => true`).
- **Value control members:** Field.Control (and Input on it) and PasswordField.Input carry both
  halves on their one element through `useFieldValueControl`, with its text, focus, blur and Enter
  handling; PasswordField.Input owns a `FieldControlStore`. An Input rendered as
  PasswordField.Input's element is that input's: `FieldControlOwnerContext` tells it to pass the
  given props through and register nothing, and Field.Root clears it. The list hidden input,
  NumberField, OTPField and Slider put them on two elements: the trigger, the visible input,
  OTPField's slots or each Slider.Thumb's range input is the field's focus target
  (`attachFocusTarget`), while a hidden input, or the thumb's range input, is the native input
  (`useFieldNativeInput` with a mirror). Slider's thumbs and OTPField's slots each hold the field's
  focused state with their own store as the token, since they share one value and one field link
  (see [concepts.md](concepts.md), "Value controls").

## Not a family

Meter, Progress and Slider share part names, not what they do. Their Labels use the claimed id
recipe; nothing else is shared.

## Exceptions

These follow the part shape (sections, one intent per handler) and no recipe.

| Part or module                                     | Why it stands alone                                                        |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| Drawer's Viewport, SwipeArea and swipe             | The swipe runs every frame on the platform; only its end is a store call   |
| Slider's Thumb and Control                         | Pointer math against a track, and a script that runs before hydration      |
| Combobox's Input                                   | Text entry with composition, caret and inline completion                   |
| NavigationMenu's Trigger, Positioner, Popup, Arrow | No handle, one store per trigger, its own sizing and guards                |
| ContextMenu's Trigger                              | A region, not a button; opens at the pointer                               |
| Menu's filter and submenus                         | A text filter over a tree of menus, and the pointer's handoff between them |
| Toast                                              | A manager made outside components, a hotkey, a swipe                       |
| ScrollArea                                         | Scroll measuring with no store decision in it                              |
| Tabs' Indicator                                    | Measures the active tab; a script that runs before hydration               |
| OTPField's Input                                   | One input per character, with its own paste and focus rules                |
| The focus manager                                  | One idea in one file: a popup's focus on open, while open and on close     |
