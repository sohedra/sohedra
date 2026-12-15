# Lynx expert: decisions

What's already decided about the binding, the modules and the Lynx primitives, and what's known and
open. The expert never re-raises a **Settled** item as a finding.

Last reviewed: `cbbfaa0c` (2026-12-15, the dependency update and Lynx's build plugin 0.3; Popover
complete on Lynx at `98909914`). Until a review moves it, `scripts/expert-scope.ts` reports what
changed since.

## Settled

- **Svelte runs on the background thread, in one mode;** the main thread only applies patches and
  runs main-thread functions.
- **The first frame is on by default,** drawn with Svelte's server renderer and adopted by the
  background. The main thread is Svelte's server: every import loads there, and `BROWSER` from
  `esm-env` is false there. A `<svelte:boundary>` with `pending` keeps its children out of the first
  frame only.
- **One Lynx version at a time:** Lynx 4.2 and later. No compatibility path for older engines or
  options while there are no users.
- **Svelte's spelling where the meaning is Svelte's** (`ontap`, `main-thread:ontap`); Lynx's own
  concept where the behavior differs (the main thread, native gestures, `overlay`,
  `accessibility-*`), never simulated; and a build error, naming the Lynx way, for a web habit that
  can't work.
- **The Lynx peer range of Svelte ends at a minor** (`~5.61.0`), widened one minor at a time.
- **No Lynx for Web target** for now: neither a browser preview nor production web.
- **HarmonyOS is not tested.**
- **Lynx parts set every stable `accessibility-*` attribute that describes them,** also where an
  engine bug drops it today; the fix belongs in the engine. Attributes still only proposed upstream
  wait until Lynx's maintainers agree on their names.
- **The Lynx registry styles parts by class** (`slot-<component>-<part>`), since attribute selectors
  never match.
- **Arrows end at the popup's edge,** so a fade on Android never cuts them off; Popover and Tooltip
  popups set `overlap={false}` only while they have an Arrow.
- **The Positioner is laid out at the page's corner and moved with `transform`,** as on the web, so
  a shrink-to-fit popup near the right edge keeps its width.
- **A main-thread drag writes `transform` itself,** never a CSS variable.
- **Web-only components:** CSPProvider and PreviewCard. Their stores still live in core.
- **The Lynx primitives move in after the web's:** once every component is in core and on the web,
  the Lynx parts follow, with the web as their reference. Until then no part moves to Lynx.

## Known and open (don't report again, check whether fixed)

- **A desktop popup sits outside its Portal's view:** on desktop the view has no size, at the
  layer's origin, so a click on the popup relies on Lynx hit-testing a child past its parent's box
  (unchecked on Clay). The Arrow's `-6px` fits a 12 px arrow only.

- **A tap on Popover.Backdrop is unchecked on Android and desktop** (it works in the iOS simulator):
  it closes the popover only if a tap inside the overlay bubbles to the page's root and the
  Backdrop's `event-through={false}` overrides its layer view's; on desktop it sticks out past the
  zero-size view. The engine fake models neither.

- **Frame order is unprobed on Lynx:** the web and the terminal run a frame's callbacks before the
  microtasks they queue; whether Lynx's background `requestAnimationFrame` does is unchecked. It
  matters only if core comes to rely on it.

- **A close without an animation finishes about 50 ms later on Lynx** than on the web, and the 50 ms
  window for an animation's start has little margin on Android.
- **On iOS Popover.Arrow keeps the size it mounted with,** since later reports carry its transform:
  a resized arrow, or a turned one in a `keepMounted` popup (about 2.5 px), sits off centre.
- **An open popover with no anchor shows neither popup nor Backdrop,** with no warning.
- **On iOS a popup's Arrow sits 0.7 to 0.8 px off the trigger's centre:** the arrow is measured at
  the popup's starting scale. Taking its size from `layoutchange` would fix it.
- **A Lynx popup reopened during its exit animates from where it was.**
- **A popup inside a native overlay reports "opened completely" before its slide ends** (Android).
- **A part with text inside is two screen-reader stops on Android** (engine).
- **A popover opened inside a modal dialog is out of the screen reader's reach.**
- **Nothing stops the Lynx primitives from using a built-in the engines lack** beyond what the
  binding's build refuses.
- **The Lynx focus manager** will need the web's `tick()` wait for initial focus when it moves in.
- **Core changed shape since the Lynx trial:** stores and building blocks take `(props, deps)`, a
  popup's wirings read one `PopupView`, a part's state comes from core, and lifetime work stops with
  `stop()`. The Lynx parts follow core as it is when they move in.
- **The newest `Intl` polyfill leaves a page blank.**
- **The focus record's settle wait on a phone is unmeasured:** whether input B's `focus` reaches the
  background thread before a 0 ms timer started in A's `blur` (Android and iOS, taps and
  `invoke("focus")`) decides the wait the Lynx host sets. Measure it with the Lynx focus writer.
- **Lynx on desktop:** whether generic `focus` and `blur` on views can be heard page-wide is
  unchecked.
- **The layout check treats `import { type A } from …` as erased,** but under `verbatimModuleSyntax`
  it loads the module. Only `no-import-type-side-effects` in the lint config keeps a rules file from
  reaching runes that way; counting it as a value import would close it.
- **Core reads an unknown pointer type (`""`) as mouse-like:** a Lynx host reports `"touch"` on
  every tap and press intent (`pointerSeen`, the hover's `pointerType`, `pointerEntered`,
  `pressStarted`), and a Select item, which starts at `"mouse"`, needs `pressStarted("touch")`
  first.
- **Lynx on desktop:** whether mouse or pen input carries a type a host could report is unchecked.
- **ScrollArea on a right-to-left `scroll-view`:** core takes the web's negative `scrollLeft` in
  right to left; whether Lynx reports it that way is unmeasured (Android and iOS). If not, the Lynx
  host converts it before passing it in.
- **Core's hover, Tooltip trigger and Field control intents call `flushSync`:** a Lynx host calls
  them from handlers and timers, never inside an effect; the binding's event dispatch must not run
  handlers inside one.
- **Parts take the platform's services in their own deps,** no longer through their root or popup:
  NumberField's steppers, Toast.Viewport, a popup's hover, focus opening and safe polygon, and
  NavigationMenu's trigger and content. A Lynx host passes them the one platform object it gives the
  root (one per page); a second would split the focus record. A detached trigger's timers now run on
  it too: before a Root attaches they fire into the handle's store, which never opens.
- **The Lynx key map:** whether Clay Android and iOS report W3C `key` names and the modifiers
  decides whether the Lynx `readMove` reuses the web's table. Measure with a hardware keyboard on
  both. A host without a text field's caret at key time passes `textInput: null`, and an arrow then
  leaves a field inside a toolbar.
- **Tabs.Tab's selected and disabled states aren't announced:** the tab says `button` only, since
  Android drops the role for any other trait. iOS wants `button,selected` and `button,disabled`,
  which needs per-platform output and comma lists in the binding's typings.
- **Tabs.Indicator ignores a list border:** Lynx reports border boxes and an absolute child starts
  inside the padding box; a border goes on an inner view. On a device: whether a box from the late
  listener's `boundingClientRect` (scroll taken off) mixes with `layoutchange` boxes after a scroll.
- **A disabled Switch or Tabs.Tab keeps its tap listener,** which Android's source turns into an
  offered click action (`CustomAccessibilityDelegateCompat.java:117-121`, not measured). On a device
  with TalkBack: does a disabled one say "double tap to activate"? If so, drop `ontap` while
  disabled.
- **Switch.Root has no on/off state for assistive technology:** iOS reads "Button" only (it ignores
  the role description). Waits on who supplies state words, or comma traits (`button,selected`).

## Revisit

Nothing yet.
