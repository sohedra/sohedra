# @sohedra/primitives-lynx

The components on Lynx: Svelte parts over core's stores, on Lynx's background thread through the
binding (`@sohedra/svelte-lynx`). Private.

- Start from the web twin of what you change. A part reads its store and wires Lynx's elements;
  decisions stay in core. A new part or unit: `packages/primitives-core/ARCHITECTURE.md` § Parts and
  § Rules. Follow the web's names: `src/components/<x>/<x>-<part>.svelte`, `src/foundation/<job>/`.
- Lynx's rules: no element `bind:` other than `bind:this`, transitions, `on:`, `{@html}` or
  `<svelte:window>`; no DOM names (`tsconfig.json` has no DOM library). Lynx's elements, events and
  attributes come from `@sohedra/svelte-lynx`.
- **Layout is pushed, not read.** Lynx reports a box with `layoutchange`, kept in
  `foundation/kernel` for core's synchronous reads; a placement measures with `boundingClientRect`,
  which answers asynchronously. A page sets `keepPage` and `keepScroll` on its scrolling root.
- **State reaches `children`:** a part on an element renders `children` with `{ state }`, as the
  web's parts do. A part renders its view with `Part`, as the web's do: its own props on the tag,
  the user's as `user`, what must stay its own in `after`, and hiding (`display: none`) with
  `hidden`.
- **Animations** (`foundation/presence`): Lynx tells of an element's transitions and keyframes by
  events on that element alone, and never says that an update started none. `useAnimations` asks for
  the element's box after the update: every start has been told of by the time Lynx answers. State
  is classes, `ui-open` or `ui-side-bottom` (`<x>-attributes.ts`), since Lynx matches no attributes.
- **A popup's Portal draws its view in its own `<overlay>`** at the page's root
  (`foundation/portal`), never in another overlay. On a phone that view fills the screen and lets a
  tap through; the Positioner sets `event-through={false}` so the popup takes its taps.
- **A keyboard on a desktop:** a pressable part takes `useButton`, whose `after` has the part's
  `ontap` hear Enter and Space too (not on a phone, which sends the page no key), a roving item
  `useRovingFocusItem` (the arrows, Home and End), with W3C key names (`foundation/press`,
  `foundation/move`). Each focusable element feeds the focus record itself (`useFocusRecord`):
  Lynx's focus and blur don't bubble.
- **What closes a popup** (`foundation/dismiss`, which `usePopupRoot` calls): taps at the binding's
  `page`, capture and bubble, and close requests from the popup's `<overlay>`, which Android's Back
  sends; the highest open popup answers one. The binding hands each listener its own copy of an
  event, so `sameTap` maps the copies of one tap to one object.
- **Tests** (`tests/components/<x>/`, `tests/foundation/<job>/`, helpers in `tests/kit/`) run on the
  binding's fake Lynx in Node, with `@sohedra/svelte-lynx/testing`; they play Lynx's layout with
  `fireEvent.layout()`. `screen` leaves out what is hidden: hold an element from before, or read its
  parent's `children`. No phone run is part of `test`. `tsconfig.tests.json` checks them with Node's
  globals, which `src` must do without.
