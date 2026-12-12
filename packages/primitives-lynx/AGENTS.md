# @sohedra/primitives-lynx

The components on Lynx: Svelte parts over core's stores, on Lynx's background thread through the
binding (`@sohedra/lynx`). Private. So far it holds Popover, Switch, Tabs and DirectionProvider.

- Read `contributing/architecture.md` (the component file set, the package standard) and
  `packages/lynx/AGENTS.md` first. A part reads its store and wires Lynx's elements; decisions stay
  in core. Follow the web's names: `src/components/<x>/<x>-<part>.svelte`, `src/foundation/<job>/`.
- Lynx's rules: no element `bind:`, transitions, `on:`, `{@html}` or `<svelte:window>`; no DOM names
  (`tsconfig.json` has no DOM library). Lynx's elements, events and attributes come from
  `@sohedra/lynx/elements`.
- **Layout is pushed, not read.** Lynx reports a box with `layoutchange`, kept in
  `foundation/kernel` for core's synchronous reads; a placement measures with `boundingClientRect`,
  which answers asynchronously. A page sets `keepPage` and `keepScroll` on its scrolling root.
- **State reaches `children`:** a part on an element renders `children` with `{ state }`, as the
  web's parts do. A part that places or hides its view writes its `style` first and the user's after
  it; hiding (`display: none`) comes last.
- **A popup's Portal draws its view in its own `<overlay>`** at the page's root
  (`foundation/portal`): Lynx crashed removing an overlay nested in another's (Android, 2026-12-11).
  On a phone that view fills the screen and lets a tap through; the Positioner sets
  `event-through={false}` so the popup takes its taps.
- **Taps reach a popup's dismissal at the page's `root`**, capture and bubble. The binding hands
  each listener its own copy of an event, so `sameTap` maps the copies of one tap to one object.
- **Tests** (`tests/components/<x>/`, `tests/foundation/<job>/`, helpers in `tests/kit/`) run on the
  binding's engine fake in Node; they play Lynx's layout with `report()`. No phone run is part of
  `test`. `tsconfig.tests.json` checks them with the DOM library, as the fake's elements are the
  DOM's.
