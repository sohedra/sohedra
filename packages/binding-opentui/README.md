# @sohedra/svelte-opentui

Svelte for terminal apps: the binding that runs Svelte's custom renderer on
[OpenTUI](https://github.com/anomalyco/opentui). Components, state, effects, contexts and boundaries
work as they do on the web; the elements are OpenTUI's.

> **Status: early development.** The package is private, and its API can still change.

It runs on Node.js 26.4 or later (with `--experimental-ffi` before 26.13) and on Bun 1.3.14 or
later.

- [Start](#start)
- [Elements](#elements)
- [Text](#text)
- [Events and focus](#events-and-focus)
- [The terminal](#the-terminal)
- [Time](#time)
- [Content drawn elsewhere](#content-drawn-elsewhere)
- [Plugins](#plugins)
- [Keymap](#keymap)
- [Errors](#errors)
- [Tests](#tests)
- [Builds](#builds)
- [What is different from the web](#what-is-different-from-the-web)

## Start

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { onKey } from "@sohedra/svelte-opentui";

  let count = $state(0);

  onKey((key) => {
    if (key.name === "up") count++;
  });
</script>

<box border title="Counter" padding={1}>
  <text>Pressed <b>{count}</b> times</text>
</box>
```

```ts
// main.ts
import { render } from "@sohedra/svelte-opentui";

import App from "./App.svelte";

await render(App);
```

```sh
node --import @sohedra/svelte-opentui/node main.ts
bun --preload @sohedra/svelte-opentui/bun main.ts
```

`render` takes the component's `props`, a `context`, and a `renderer`: either the config of
OpenTUI's `createCliRenderer`, or a renderer you made and keep. For what is made from the renderer,
`props` can be a function of it: `props: (renderer) => ({ … })`. `render` returns the `renderer`,
the component's `exports` and `unmount`. When the renderer ends, by Ctrl+C for one, the app is
unmounted with it. Several apps can run in one process, each on a renderer of its own, as an SSH
server needs.

For types, install `@types/node` and write in `tsconfig.json`:

```json
{
  "svelteOptions": { "namespace": "svelteOpenTUI" },
  "compilerOptions": {
    "target": "ES2023",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["node", "svelte", "@sohedra/svelte-opentui/elements"],
    "strict": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "skipLibCheck": true
  }
}
```

The two options about syntax refuse what fails only when the app starts: a type imported without
`import type`, and an enum. Then name the renderer in `svelte.config.js`, so that Svelte's tools
don't check for HTML:

```js
export default {
  compilerOptions: {
    experimental: { customRenderer: "@sohedra/svelte-opentui/internal/renderer" },
  },
};
```

## Elements

An element's props are the options of its OpenTUI class, by the same names. A prop that becomes
`undefined` goes back to its default. State can be changed in place, `options.push(…)`, and a paint
hook such as `renderAfter` draws again when state it read changes. A `<text-table>` sees a cell that
is replaced, not one whose text is changed. For thousands of options use `$state.raw` and a new
array.

Props are written in their order, so one that limits another goes first: `min` and `max` of a
`<slider>` and `maxLength` of an `<input>` before `value`, `visible` before `focused`. A
`selectedIndex` with no option yet waits for it. When options go, the highlight moves to the last
one left without an `onChange`: keep your own index within them.

| Element                                                                | What it is                                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `<box>`, `<scrollbox>`                                                 | Layout, borders and scrolling                                                        |
| `<text>`                                                               | Text, with `<span>`, `<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<a>` and `<br>` in it |
| `<input>`, `<textarea>`, `<select>`, `<tab-select>`, `<slider>`        | What a person fills in                                                               |
| `<code>`, `<markdown>`, `<diff>`, `<line-number>`                      | Source and documents                                                                 |
| `<image>`, `<video>`, `<ascii-font>`, `<text-table>`, `<frame-buffer>` | Pictures, big letters, tables, your own drawing                                      |
| `<scrollbar>`, `<embedded-terminal>`, `<time-to-first-draw>`           | A bar alone, another program's screen, a measurement                                 |

`bind:this` and attachments give the element: `focus()`, `blur()`, `contains()`, `compareOrder()`
and `renderable`, the OpenTUI object for everything else.

```svelte
<script lang="ts">
  import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

  const toEnd = (element: OpenTUIElement<"scrollbox">) => {
    element.renderable?.scrollTo(Number.MAX_SAFE_INTEGER);
  };
</script>

<scrollbox height={5} {@attach toEnd}>
  {#each { length: 20 } as _, row (row)}
    <text>row {row}</text>
  {/each}
</scrollbox>
```

`extend` adds an element of your own, or of another package, under a tag with a hyphen:

```ts
import { QRCodeRenderable } from "@opentui/qrcode";
import { extend } from "@sohedra/svelte-opentui";
import type { AttributesOf } from "@sohedra/svelte-opentui/elements";

extend({ "qr-code": QRCodeRenderable });

declare module "@sohedra/svelte-opentui/elements" {
  interface OpenTUIRenderables {
    "qr-code": QRCodeRenderable;
  }
  interface OpenTUIElements {
    "qr-code": AttributesOf<typeof QRCodeRenderable, "qr-code">;
  }
}
```

Give `extend` an object for a class whose constructor does not take its options as OpenTUI's do:
`{ class, late: ["label"] }` when a field of the class sets `label` again after `super()`, and
`fixed` for options that only the constructor reads. Your class gets an object as you wrote it, such
as a store with methods, but a copy of an object that is `$state`.

`<code>`, `<markdown>` and `<diff>` take their colors from a `SyntaxStyle`, which belongs to the
renderer's scene and to you:

```svelte
<script lang="ts">
  import { SyntaxStyle } from "@opentui/core";
  import { useRenderer } from "@sohedra/svelte-opentui";

  let { keyword = "#ff79c6" }: { keyword?: string } = $props();
  const { nativeScene } = useRenderer();
  const syntaxStyle = $derived(SyntaxStyle.fromStyles({ keyword: { fg: keyword } }, nativeScene));

  $effect(() => {
    const used = syntaxStyle;
    return () => used.destroy();
  });
</script>

<code content="const a = 1;" filetype="typescript" {syntaxStyle} />
```

To show a component for a block of a `<markdown>`, let `renderBlock` return an empty box and put the
component into it with a [`<Portal>`](#content-drawn-elsewhere):

```svelte
<script lang="ts">
  import { BoxRenderable, createMarkdownCodeBlockRenderer } from "@opentui/core";
  import type { SyntaxStyle } from "@opentui/core";
  import { Portal, useRenderer } from "@sohedra/svelte-opentui";
  import { SvelteMap } from "svelte/reactivity";

  let { content, syntaxStyle }: { content: string; syntaxStyle: SyntaxStyle } = $props();
  const renderer = useRenderer();
  const notes = new SvelteMap<BoxRenderable, string>();

  const renderBlock = createMarkdownCodeBlockRenderer({
    note(block) {
      const box = new BoxRenderable(renderer, {});
      notes.set(box, block.text);
      box.once("destroyed", () => notes.delete(box));
      return box;
    },
  });
</script>

<markdown {content} {syntaxStyle} {renderBlock} />
{#each notes as [box, text] (box)}
  <Portal target={box}><box border title="Note">{text}</box></Portal>
{/each}
```

## Text

Text needs no `<text>` around it: a run of loose text and inline elements is shown in one. White
space works as in HTML: line breaks and indentation of the source become one space, and none beside
a block element. Beside a component, an `{#if}` or a tag of your own, the one space stays, since the
build can't know what shows there. Text in an expression is shown as it is:

```svelte
<box>
  Loose text, with <b>bold</b> in it.
  <text>{"one\n  two"}</text>
</box>
```

`whiteSpace="pre"` keeps the line breaks and spaces you write between an element's tags. Formatters
don't know it and may join those lines, so tell yours to ignore the element.

## Events and focus

An event is a prop that begins with `on`, by OpenTUI's name: `onMouseDown`, `onKeyDown`, `onSubmit`.
`focused` gives an element the focus; `onFocus` and `onBlur` tell of it. A handler written as a
`function` has the OpenTUI object as its `this`.

```svelte
<script lang="ts">
  let { onsave }: { onsave: (name: string) => void } = $props();
  let name = $state("");
</script>

<input focused value={name} onInput={(value) => (name = value)} onSubmit={() => onsave(name)} />
```

Nothing moves the focus by itself: Tab is a key like others, and when an element with the focus
goes, none has it. Say who gets it back, `focused={!isDialogOpen}`.

`onInput` of an `<input>` and `onChange` of a `<slider>` or `<scrollbar>` tell what the user does,
not what your state sets, as on the web.

`onKey`, `onPaste` and `onSelection` hear the whole terminal while the component is mounted, before
the focused element does. `event.preventDefault()` keeps a key or a paste from that element, and
`event.stopPropagation()` from the handlers after this one. They run in the order their components
were mounted, so a page hears a key before a dialog that opened later: give it a condition, or use
the [keymap](#keymap), where the layer called last goes first. With `{ release: true }`, `onKey`
also hears a key that is let go, in a terminal with the Kitty protocol and a renderer made with
`useKittyKeyboard: { events: true }`.

`on` of `svelte/events` hears every other event of the renderer or of an element's `renderable`, and
returns what ends it: `$effect(() => on(renderer, "palette", update))`. Outside an effect, use
`renderer.on` and `renderer.off`. State that changes on every `"frame"` draws frames without end.

## The terminal

`useTerminal()` has the terminal's facts as state: `width`, `height`, `themeMode`, `hasFocus` (of
its window), `capabilities` and `focusedElement`. To react to a change, read the fact in an
`$effect`.

```svelte
<script lang="ts">
  import { useTerminal } from "@sohedra/svelte-opentui";

  const terminal = useTerminal();
</script>

<box flexDirection={terminal.width > 80 ? "row" : "column"}>
  <text fg={terminal.themeMode === "light" ? "black" : "white"}>{terminal.width} columns</text>
</box>
```

`useRenderer()` is OpenTUI's renderer, for the rest: the clipboard, notifications, the window's
title, the terminal's palette, suspending the app, the console. What it gives you is yours to end
when the component goes, as is an `Audio` engine or a `NativeImage` of OpenTUI. The mouse pointer,
the cursor and post-processing draw nothing by themselves, so ask for a frame:

```svelte
<script lang="ts">
  import { applyInvert } from "@opentui/core";
  import type { OptimizedBuffer } from "@opentui/core";
  import { useRenderer } from "@sohedra/svelte-opentui";

  const renderer = useRenderer();
  let isInverted = $state(false);

  $effect(() => {
    if (!isInverted) return;
    const invert = (buffer: OptimizedBuffer) => applyInvert(buffer);
    renderer.addPostProcessFn(invert);
    renderer.requestRender();
    return () => {
      renderer.removePostProcessFn(invert);
      renderer.requestRender();
    };
  });

  const pointer = () => () => setPointer("default");
  function setPointer(style: "default" | "pointer") {
    renderer.setMousePointer(style);
    renderer.requestRender();
  }
</script>

<!-- An element that goes while the mouse is over it gets no onMouseOut: the attachment ends it. -->
<box
  onMouseOver={() => setPointer("pointer")}
  onMouseOut={() => setPointer("default")}
  onMouseDown={() => (isInverted = !isInverted)}
  {@attach pointer}
>
  Invert
</box>
```

What you log, and the binding's own warnings in development, go to OpenTUI's console, which covers a
part of the app and is hidden until you show it: `renderer.console.toggle()`, on a key for one.
`OTUI_USE_CONSOLE=false` leaves the log to the terminal.

## Time

`useTimeline` makes an OpenTUI timeline that lives with the component, and `onAnimationTick` calls
you a number of times a second. Both draw what they change in the same frame. Call `useTimeline`
while the component starts; for one that an event starts, use `autoplay: false` and `restart()`.
OpenTUI's own `createTimeline` needs the renderer, `createTimeline(options, renderer)`, where a
process has more than one app.

```svelte
<script lang="ts">
  import { onAnimationTick, useTimeline } from "@sohedra/svelte-opentui";

  const bar = $state({ width: 0 });
  useTimeline({ duration: 500 }).add(bar, { width: 20, duration: 500, ease: "outQuad" });

  let frame = $state(0);
  onAnimationTick(8, () => frame++);
</script>

<box width={bar.width} height={1} backgroundColor="cyan" />
<text>{"|/-\\"[frame % 4]}</text>
```

## Content drawn elsewhere

`<Portal>` shows its children in another element, or above the whole app without a `target`. They
keep their contexts, their boundaries and their state.

```svelte
<script lang="ts">
  import { Portal } from "@sohedra/svelte-opentui";

  let isOpen = $state(false);
</script>

<box onMouseDown={() => (isOpen = true)}>Open</box>
{#if isOpen}
  <Portal>
    <box position="absolute" top={2} left={4} border>A dialog</box>
  </Portal>
{/if}
```

`mount(Dialog, { target: renderer.root })` and `unmount` do the same from code outside a component.
They are for what is added to an app: the app itself ends with the `unmount` that `render` returned.
`elementOf` gives the element of any OpenTUI object, and null for one that has none.

With OpenTUI's `screenMode: "split-footer"`, `writeToScrollback(renderer, Component, { props })`
draws a component once into the terminal's history, above the running app. The renderer that
`useRenderer()` gives it can draw, but has no terminal to ask or to write to. What takes time to
draw, as highlighted code or an image does, needs a surface of OpenTUI's:

```svelte
<script lang="ts">
  import type { ScrollbackSurface, SyntaxStyle } from "@opentui/core";
  import { Portal, useRenderer } from "@sohedra/svelte-opentui";
  import { tick } from "svelte";

  let { syntaxStyle }: { syntaxStyle: SyntaxStyle } = $props();
  const renderer = useRenderer();
  let content = $state("");
  let shown: ScrollbackSurface | null = $state.raw(null);
  let printed = Promise.resolve();

  /** One after the other: they share what is shown. */
  export function print(source: string): Promise<void> {
    const printing = printed.then(() => printNow(source));
    printed = printing.catch(() => {});
    return printing;
  }

  async function printNow(source: string) {
    const surface = renderer.createScrollbackSurface({ startOnNewLine: true });
    try {
      content = source;
      shown = surface;
      await tick();
      await surface.settle();
      surface.commitRows(0, surface.height);
    } finally {
      shown = null;
      await tick();
      surface.destroy();
    }
  }
</script>

{#if shown}
  <Portal target={shown.root}><code {content} filetype="typescript" {syntaxStyle} /></Portal>
{/if}
```

For a stream, commit rows as they become final, since the terminal keeps them as they are: all but
the last of a text, and the first `committedBlockCount` blocks of a `<markdown streaming>`.

## Plugins

`createSvelteSlotRegistry` and `createSlot` are for apps that others extend: a plugin fills the
places the app offers. A renderer has one registry, always with the same context, so make it beside
the renderer, in a file that hot reload does not run again:

```ts
// plugins.ts
import type { CliRenderer } from "@opentui/core";
import { createSvelteSlotRegistry } from "@sohedra/svelte-opentui";

export interface Slots {
  statusbar: { user: string };
}

/** What every plugin gets. */
const host = { version: 1 };

export const registryOf = (renderer: CliRenderer) =>
  createSvelteSlotRegistry<Slots, typeof host>(renderer, host);
```

```svelte
<script lang="ts">
  import { createSlot, useRenderer } from "@sohedra/svelte-opentui";
  import { onDestroy } from "svelte";

  import { registryOf } from "./plugins.ts";

  const registry = registryOf(useRenderer());
  const Slot = createSlot(registry);

  let remove: (() => void) | null = $state.raw(null);
  function toggle() {
    if (remove === null) {
      remove = registry.register({ id: "clock", slots: { statusbar: () => clock } });
    } else {
      remove();
      remove = null;
    }
  }
  // The registry lives longer than this component.
  onDestroy(() => remove?.());
</script>

{#snippet clock()}<text>12:00</text>{/snippet}

<Slot name="statusbar" user="ada" mode="replace">No plugin yet</Slot>
<box onMouseDown={toggle}>Clock</box>
```

`register` checks that a plugin's component takes the props of its slot. Those can't be named
`name`, `mode` or `children`, which are the slot's own, or `context`, by which a plugin gets the
host's.

By `mode`, the plugins go after the children (`"append"`, the default), all of them take their place
(`"replace"`), or only the first does (`"single_winner"`). A plugin's error goes to the registry's
`onPluginError` and leaves the others alone; the slot shows the `pluginFailurePlaceholder` you gave
`createSlot` there. A plugin's function that failed is asked again when what it read changes. Only
an error in a plugin's cleanup is the app's own. `createTreeSlot` does the same for OpenTUI's
`SlotTree`, where plugins can also wrap and replace. For plugins loaded at run time, see
[Builds](#builds).

## Keymap

`@sohedra/svelte-opentui/keymap` connects
[`@opentui/keymap`](https://www.npmjs.com/package/@opentui/keymap), which you install yourself. A
keymap lives as long as its renderer, so make it where the app starts, not in a component:

```ts
// main.ts
import { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui";
import { render } from "@sohedra/svelte-opentui";

import App from "./App.svelte";

await render(App, { props: (renderer) => ({ keymap: createDefaultOpenTuiKeymap(renderer) }) });
```

```svelte
<script lang="ts">
  import type { createDefaultOpenTuiKeymap } from "@opentui/keymap/opentui";
  import { setKeymap, useBindings } from "@sohedra/svelte-opentui/keymap";

  let { keymap }: { keymap: ReturnType<typeof createDefaultOpenTuiKeymap> } = $props();
  let isEditing = $state(false);

  setKeymap(() => keymap);
  useBindings(() => ({
    enabled: !isEditing,
    bindings: [{ key: "ctrl+e", cmd: () => void (isEditing = true) }],
  }));
</script>

<text>{isEditing ? "editing" : "ctrl+e to edit"}</text>
```

`keymapLayer` is an attachment, for keys that work while the focus is in an element. `useKeymap`
gives the keymap to run a command, `useKeymap().current.dispatchCommand("save")`. `useActiveKeys`
and `usePendingSequence` are what a help bar shows, and `useKeymapSelector` reads anything else of
the keymap as state. `reactiveMatcher` is for an `enabled` in a layer you register yourself. Install
the keymap's addons in the script, not in an `$effect`: the bindings of the components inside are
compiled before that runs.

## Errors

A `<svelte:boundary>` catches the errors of the components in it, also those OpenTUI throws for an
option. An error no boundary catches rejects `render` while the app starts. Later it ends that app
and is thrown as an uncaught error. Other apps of the process go on. The terminal is restored first
if `render` made the renderer. **One of your own stays as it is,** and keeps the process and the
screen: destroy it yourself, for one with `process.on("uncaughtException", …)`.

An error in a handler ends nothing and reaches no boundary, as on the web. It is logged in OpenTUI's
console, whether it is of a key, a paste, the focus, a tick or a timeline. For one of the mouse, the
renderer has a `"handler:error"` event, and for one in a paint hook `"render:error"`.

## Tests

```ts
import { testRender } from "@sohedra/svelte-opentui/testing";

const app = await testRender(App, { renderer: { width: 40, height: 10 } });
app.mockInput.pressArrow("up");
await app.renderOnce();
console.log(app.captureCharFrame());
await app.dispose();
```

It returns what OpenTUI's `createTestRenderer` does, with the component's `exports` and `unmount`.
In Vitest, add the Vite plugin below.

- `props` can be a function of the renderer here too, as an app with a keymap needs.
- Escape comes some milliseconds late, since other keys begin with it. With
  `renderer: { kittyKeyboard: true }` it comes at once.
- What talks to the terminal itself throws on a test renderer: `setTerminalTitle`,
  `copyToClipboardOSC52`, `triggerNotification` and `suspend`. Replace those your app calls.

## Builds

| Host                   | How                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| Node.js                | `node --import @sohedra/svelte-opentui/node main.ts`                                      |
| Bun                    | `bun --preload @sohedra/svelte-opentui/bun main.ts`                                       |
| `Bun.build`            | `plugins: [opentui()]` from `@sohedra/svelte-opentui/bun`; with `compile`, one executable |
| Vite, Vitest, Rolldown | `plugins: [opentui()]` from `@sohedra/svelte-opentui/vite`; Vite needs `build.ssr`        |

All of them read `compilerOptions` from the app's `svelte.config.js`; an installed app never reads
the one of the folder it is started in. Preprocessors don't run. Types of TypeScript need none, but
enums and other TypeScript that makes code don't compile in a component, nor in a `.svelte.ts`
module on Node.js and Vite.

On Bun, the lines in a stack trace of a `.svelte` file are those of the compiled code: Node.js shows
the ones you wrote. Bun also ignores `// svelte-ignore` in a `.svelte.ts` module; use
`warningFilter`.

A package names its Svelte files in `exports`, under the condition `svelte`: the older `svelte`
field alone is not read. When a package made with Svelte is installed in two versions, every import
gets the app's own on Bun, with a warning.

**Hot reload** swaps a changed component and keeps the state of the rest. For the two loaders, set
`compilerOptions.hmr`; Vite's dev server and `bun --hot` have it on. A version that does not compile
or that throws while it starts, in its effects too, is logged, and the one before stays.

With the loaders, a change in any other file, or in what a `<script module>` exports, needs a
restart, and a warning says so. `bun --hot` runs the whole program again instead, but for a
`.svelte.ts` module. Vite swaps the components that import the file, and runs the program again when
something else does. Before a program runs again, its apps end and the terminal is restored. A timer
or a server it started outside its components goes on, so end those with the renderer's `"destroy"`
event. After a mistake in such a file, Vite needs a restart.

Vite's `vite` command only serves files, so start the app from a script:

```ts
// dev.ts
import { createServer, createServerModuleRunner } from "vite";

// Vite's log of each change would be written over the app.
const server = await createServer({
  logLevel: "error",
  server: { middlewareMode: true, ws: false },
});
await createServerModuleRunner(server.environments.ssr).import("/main.ts");
```

Ctrl+C ends the app, and a second one ends Vite or `bun --hot`.

**Plugins loaded at run time** must use the app's own Svelte. An app that runs from its files shares
it by itself; a bundled one calls `shareRuntimeModules()` from
`@sohedra/svelte-opentui/runtime-modules` before it loads the first. Name what else the plugins
import, and import the loader, `/node` or `/bun`, if they are `.svelte` files:

```ts
import "@sohedra/svelte-opentui/node";
import * as openTuiKeymap from "@opentui/keymap";
import * as keymap from "@sohedra/svelte-opentui/keymap";
import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

shareRuntimeModules({ "@opentui/keymap": openTuiKeymap, "@sohedra/svelte-opentui/keymap": keymap });
```

**Executables** come from a script with `Bun.build` and `compile`, since `bun build --compile` takes
no plugin. For one of [Node.js](https://nodejs.org/api/single-executable-applications.html), bundle
the output once more with `bun build dist/main.js --target=node`: the plugins leave `@opentui/core`
out of the bundle. The executable must also carry OpenTUI's native files and unpack them before the
app starts, as [OpenTUI's guide](https://opentui.com/docs/reference/standalone-executables) shows.
Its startup code and the bundle import the same names from Node.js, so rename those in the first.

**Grammars** for `addDefaultParsers` can be imported `with { type: "file" }` only on Bun. On Node.js
give their paths, `fileURLToPath(new URL("./grammar.wasm", import.meta.url))`, and copy the files
beside a bundle.

## What is different from the web

- There is no CSS: `<style>`, `class` and `style` are errors. Every option is a prop, and a set of
  them is an object you spread: `<box {...card} />`.
- `bind:value` does not work on elements, as for every custom renderer of Svelte. Use `value` with
  `onInput`. `<textarea>` has no text in its events and takes only an `initialValue`: read
  `element.renderable.plainText`, and write with `setText`.
- Svelte refuses `transition:`, `animate:`, `{@html}` and `<svelte:window>` here.
- White space beside a `<br>` goes, but not where the `<br>` ends a block: write `{/each}` and the
  text after it without a space between them.
- Option names keep their case, `flexDirection`. The editor shows them in lower case on hover, since
  Svelte's language tools write HTML attributes that way.
- Some options are read only when the element is made, `buffered` for one. A change is an error; put
  the element in a `{#key}`.
- `renderable` can be another object later: when `<text content>`, `<select font>` or `<diff diff>`
  becomes `undefined`, and when a `<Portal>` around the element waited for its target.

How the package works inside is in [ARCHITECTURE.md](ARCHITECTURE.md).
