# @sohedra/svelte-opentui

Build terminal apps with Svelte. This package renders Svelte components with
[OpenTUI](https://github.com/anomalyco/opentui). Components, state, effects, contexts and boundaries
work as they do on the web, but you write OpenTUI's elements instead of HTML.

> **Status: early development.** The package is private, and its API can still change.

You need Node.js 26.4 or later (with `--experimental-ffi` before 26.13) or Bun 1.3.14 or later.

- [Getting started](#getting-started)
- [Elements](#elements)
- [Text](#text)
- [Events and focus](#events-and-focus)
- [The terminal](#the-terminal)
- [Animation](#animation)
- [Portals and scrollback](#portals-and-scrollback)
- [Plugins](#plugins)
- [Keymap](#keymap)
- [Errors](#errors)
- [Testing](#testing)
- [Running and building](#running-and-building)
- [Differences from the web](#differences-from-the-web)

## Getting started

Write a component:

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

Render it:

```ts
// main.ts
import { render } from "@sohedra/svelte-opentui";

import App from "./App.svelte";

await render(App);
```

Then start the app with the loader for your runtime:

```sh
node --import @sohedra/svelte-opentui/node main.ts
bun --preload @sohedra/svelte-opentui/bun main.ts
```

`render` takes these options:

- `props`: the component's props. If you need the renderer to make them, pass a function:
  `props: (renderer) => ({ … })`.
- `context`: the contexts the component gets.
- `renderer`: the config for OpenTUI's `createCliRenderer`, or a renderer you created yourself.

It returns the `renderer`, the component's `exports` and an `unmount` function. When the renderer
ends, for example on Ctrl+C, the app is unmounted too. You can run several apps in one process, each
on its own renderer, which is what an SSH server needs.

### TypeScript and editor setup

Install `@types/node` and `@sveltejs/ts-content-mapper`, with which TypeScript reads `.svelte`
files, and add this to `tsconfig.json`:

```json
{
  "contentMappers": [{ "package": "@sveltejs/ts-content-mapper" }],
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

`verbatimModuleSyntax` and `erasableSyntaxOnly` catch code that would otherwise fail only when the
app starts: a type imported without `import type`, and an enum.

Then name the renderer in `svelte.config.js`, so that Svelte's tools don't check your components as
HTML:

```js
export default {
  compilerOptions: {
    experimental: { customRenderer: "@sohedra/svelte-opentui/internal/renderer" },
  },
};
```

## Elements

| Element                                                                | What it is                                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `<box>`, `<scrollbox>`                                                 | Layout, borders and scrolling                                                        |
| `<text>`                                                               | Text, with `<span>`, `<b>`, `<strong>`, `<i>`, `<em>`, `<u>`, `<a>` and `<br>` in it |
| `<input>`, `<textarea>`, `<select>`, `<tab-select>`, `<slider>`        | Form controls                                                                        |
| `<code>`, `<markdown>`, `<diff>`, `<line-number>`                      | Source code and documents                                                            |
| `<image>`, `<video>`, `<ascii-font>`, `<text-table>`, `<frame-buffer>` | Pictures, large lettering, tables, your own drawing                                  |
| `<scrollbar>`, `<embedded-terminal>`, `<time-to-first-draw>`           | A standalone scrollbar, another program's screen, a time measurement                 |

An element's props are the options of its OpenTUI class, with the same names. Setting a prop to
`undefined` restores its default.

You can change state in place, as in `options.push(…)`. For thousands of options, use `$state.raw`
and assign a new array instead. A `<text-table>` updates when you replace a cell, but not when you
change the text of an existing one. A paint hook such as `renderAfter` draws again when state it
read changes.

Props are applied in the order you write them, so put a prop that limits another one first:

- `min` and `max` of a `<slider>` before `value`
- `maxLength` of an `<input>` before `value`
- `visible` before `focused`

If `selectedIndex` points to an option that doesn't exist yet, it takes effect once the option does.
If you remove options, the highlight moves to the last one left without calling `onChange`, so keep
your own index in range.

### Getting at the element

`bind:this` and attachments give you the element. It has `focus()`, `blur()`, `contains()` and
`compareOrder()`. For everything else, use `renderable`, the OpenTUI object behind it.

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

### Adding your own elements

Use `extend` to add an element of your own or from another package. Its tag needs a hyphen:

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

Some classes don't handle their constructor options the way OpenTUI's do. For those, pass `extend`
an object, `{ class, late, fixed }`:

- `late: ["label"]` if a field of the class sets `label` again after `super()`.
- `fixed` for options that only the constructor reads.

Objects you pass as props reach your class as they are, so a store with methods works. An object
that is `$state` arrives as a copy.

### Syntax highlighting

`<code>`, `<markdown>` and `<diff>` take their colors from a `SyntaxStyle`. Create it with the
renderer's `nativeScene`, and destroy it when you're done with it:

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

### Components inside markdown

To show a component for a block of a `<markdown>`, return an empty box from `renderBlock` and put
the component into it with a [`<Portal>`](#portals-and-scrollback):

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

You don't need a `<text>` around text. Loose text and the inline elements next to it are shown as
one block. White space works as in HTML: line breaks and indentation in the source become one space,
and there is none next to a block element. Next to a component, an `{#if}` or a custom element, that
one space stays. Text in an expression is shown as it is:

```svelte
<box>
  Loose text, with <b>bold</b> in it.
  <text>{"one\n  two"}</text>
</box>
```

`whiteSpace="pre"` keeps the line breaks and spaces you write between an element's tags. Formatters
don't know about it and may join those lines, so tell yours to ignore the element.

## Events and focus

Events are props with OpenTUI's names, such as `onMouseDown`, `onKeyDown` and `onSubmit`. If you
write a handler as a `function`, its `this` is the OpenTUI object.

```svelte
<script lang="ts">
  let { onsave }: { onsave: (name: string) => void } = $props();
  let name = $state("");
</script>

<input focused value={name} onInput={(value) => (name = value)} onSubmit={() => onsave(name)} />
```

As on the web, `onInput` of an `<input>` and `onChange` of a `<slider>` or `<scrollbar>` fire for
what the user does, not for values you set.

### Focus

`focused` gives an element focus, and `onFocus` and `onBlur` tell you when it changes. A left click
focuses the nearest focusable element under the mouse, unless the renderer's config has
`autoFocus: false`. Tab doesn't move focus. When the focused element is removed, nothing has focus.
Decide what gets it back, for example with `focused={!isDialogOpen}`.

### Listening to the whole terminal

`onKey`, `onPaste` and `onSelection` listen to the whole terminal while the component is mounted.
They run before the focused element gets the event. `event.preventDefault()` keeps a key or a paste
from that element, and `event.stopPropagation()` keeps it from the handlers that come after.

Handlers run in the order their components were mounted, so a page gets a key before a dialog that
opened later. Add a condition to the page's handler, or use the [keymap](#keymap), where the layer
added last goes first.

To hear when a key is released, pass `{ release: true }` to `onKey`. This needs a terminal with the
Kitty protocol and a renderer created with `useKittyKeyboard: { events: true }`.

For any other event of the renderer or of an element's `renderable`, use `on` from `svelte/events`.
It returns a function that removes the listener, so you can return it from an effect:
`$effect(() => on(renderer, "palette", update))`. Outside an effect, use `renderer.on` and
`renderer.off`. Don't change state on every `"frame"` event: each change draws another frame, so it
never stops.

## The terminal

`useTerminal()` gives you facts about the terminal as state: `width`, `height`, `themeMode`,
`hasFocus` (whether its window has focus), `capabilities` and `focusedElement`. To react to a
change, read the value in an `$effect`.

```svelte
<script lang="ts">
  import { useTerminal } from "@sohedra/svelte-opentui";

  const terminal = useTerminal();
</script>

<box flexDirection={terminal.width > 80 ? "row" : "column"}>
  <text fg={terminal.themeMode === "light" ? "black" : "white"}>{terminal.width} columns</text>
</box>
```

`useRenderer()` returns OpenTUI's renderer, for everything else: the clipboard, notifications, the
window title, the terminal's palette, suspending the app and the console. Clean up what you create
with it when the component is destroyed. The same goes for OpenTUI's `Audio` engine and
`NativeImage`.

Changes to the mouse pointer, the cursor and post-processing don't draw a frame, so request one:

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

### Logging

Your logs, and this package's warnings in development, go to OpenTUI's console. It covers part of
the app and is hidden until you call `renderer.console.toggle()`, for example on a key. Set
`OTUI_USE_CONSOLE=false` to log to the terminal instead.

## Animation

`useTimeline` creates an OpenTUI timeline that lasts as long as the component. `onAnimationTick`
calls you a given number of times per second. What either one changes is drawn in the same frame.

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

Call `useTimeline` while the component starts. If an event should start the timeline, pass
`autoplay: false` and call `restart()` in the event.

If you use OpenTUI's own `createTimeline` in a process with more than one app, pass it the renderer:
`createTimeline(options, renderer)`.

## Portals and scrollback

`<Portal>` shows its children in another element, or above the whole app if you leave out `target`.
The children keep their contexts, boundaries and state.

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

To do the same from code outside a component, use `mount(Dialog, { target: renderer.root })` and
`unmount`. They only add to a running app. To end the app itself, call the `unmount` that `render`
returned.

`elementOf` returns the element of an OpenTUI object, or null if it has none.

### Writing to the scrollback

With OpenTUI's `screenMode: "split-footer"`, `writeToScrollback(renderer, Component, { props })`
draws a component once into the terminal's history, above the running app. Inside that component,
`useRenderer()` returns a renderer that can draw but has no terminal to query or write to.

Content that takes time to draw, such as highlighted code or an image, needs one of OpenTUI's
scrollback surfaces:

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

The terminal can't change rows once they are committed, so when you stream content, commit only the
rows that are final. For text, that is all but the last row. For a `<markdown streaming>`, it is the
first `committedBlockCount` blocks.

## Plugins

If you want others to extend your app, `createSvelteSlotRegistry` and `createSlot` let you define
slots that plugins fill. If you load plugins at run time, also read
[Plugins loaded at run time](#plugins-loaded-at-run-time).

A renderer has one registry, and it must always get the same context. Create it in a file that hot
reload doesn't run again:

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

`register` checks that a plugin's component takes the props of its slot. A slot's props can't be
named `name`, `mode`, `children` or `context`. The first three belong to the slot itself, and
`context` is how a plugin gets the host's context.

`mode` decides where plugins are shown:

- `"append"` (the default): after the slot's children.
- `"replace"`: all plugins, in place of the children.
- `"single_winner"`: only the first plugin, in place of the children.

If a plugin throws, the error goes to the registry's `onPluginError` and the other plugins keep
working. The slot shows the `pluginFailurePlaceholder` you passed to `createSlot` in its place. A
plugin function that failed runs again when state it read changes. An error in a plugin's cleanup is
not caught this way and counts as an error of your app.

`createTreeSlot` does the same for OpenTUI's `SlotTree`, where plugins can also wrap and replace
content.

## Keymap

`@sohedra/svelte-opentui/keymap` connects
[`@opentui/keymap`](https://www.npmjs.com/package/@opentui/keymap) to your components. Install
`@opentui/keymap` yourself. A keymap lives as long as its renderer, so create it where the app
starts, not in a component:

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

The other functions:

- `keymapLayer` is an attachment for keys that work only while focus is in an element.
- `useKeymap` returns the keymap, for example to run a command:
  `useKeymap().current.dispatchCommand("save")`.
- `useActiveKeys` and `usePendingSequence` give you what a help bar shows.
- `useKeymapSelector` reads anything else from the keymap as state.
- `reactiveMatcher` makes `enabled` follow state in a layer you register yourself.

Install the keymap's addons in the script, not in an `$effect`. By the time an effect runs, the
bindings of the components inside have already been compiled.

## Errors

A `<svelte:boundary>` catches errors from the components in it, including those OpenTUI throws for
an invalid option. What happens to an error that no boundary catches depends on when it is thrown:

- While the app starts, `render` rejects with it.
- Later, that app ends and the error is thrown as an uncaught error. Other apps in the process keep
  running.

If `render` created the renderer, the terminal is restored first. **If you passed in your own
renderer, you have to destroy it yourself**, for example in `process.on("uncaughtException", …)`.
Until you do, it keeps the process running and holds on to the screen.

As on the web, an error in an event handler doesn't end the app or reach a boundary. Errors from
key, paste and focus handlers, ticks and timelines are logged in OpenTUI's console. For mouse
handlers, listen to the renderer's `"handler:error"` event, and for paint hooks to `"render:error"`.

## Testing

```ts
import { testRender } from "@sohedra/svelte-opentui/testing";

const app = await testRender(App, { renderer: { width: 40, height: 10 } });
app.mockInput.pressArrow("up");
await app.renderOnce();
console.log(app.captureCharFrame());
await app.dispose();
```

`testRender` returns everything OpenTUI's `createTestRenderer` does, plus the component's `exports`
and `unmount`. In Vitest, add the [Vite plugin](#running-and-building).

- As with `render`, `props` can be a function of the renderer. An app with a keymap needs that.
- Escape arrives a few milliseconds late, because other keys start with the same code. Pass
  `renderer: { kittyKeyboard: true }` to get it at once.
- `setTerminalTitle`, `copyToClipboardOSC52`, `triggerNotification` and `suspend` throw on a test
  renderer, because they talk to the terminal directly. Replace the ones your app calls.

## Running and building

| Host                   | How                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| Node.js                | `node --import @sohedra/svelte-opentui/node main.ts`                                      |
| Bun                    | `bun --preload @sohedra/svelte-opentui/bun main.ts`                                       |
| `Bun.build`            | `plugins: [opentui()]` from `@sohedra/svelte-opentui/bun`; with `compile`, one executable |
| Vite, Vitest, Rolldown | `plugins: [opentui()]` from `@sohedra/svelte-opentui/vite`; Vite needs `build.ssr`        |

All of them read `compilerOptions` from your app's `svelte.config.js`. An installed app never reads
the config of the folder it is started in.

A few limits to know about:

- Preprocessors don't run. TypeScript types work without one, but enums and other TypeScript that
  generates code don't compile in a component. On Node.js and Vite, they don't compile in a
  `.svelte.ts` module either.
- On Bun, line numbers in stack traces of `.svelte` files are those of the compiled code. Node.js
  shows the lines you wrote.
- Bun ignores `// svelte-ignore` in a `.svelte.ts` module. Use `warningFilter` instead.
- A package must list its Svelte files in `exports` under the `svelte` condition. The older `svelte`
  field alone is not read.
- If two versions of a Svelte package are installed, every import on Bun gets the app's own version,
  with a warning.

### Hot reload

When you change a component, hot reload swaps it and keeps the state of the rest of the app. It is
on in Vite's dev server and with `bun --hot`. For the Node.js and Bun loaders, set
`compilerOptions.hmr`. If the new version doesn't compile or throws while it starts, including in
its effects, the error is logged and the previous version stays.

What happens when you change another file depends on how you run the app:

- With the loaders, you need to restart. A warning tells you so. The same goes for a change to what
  a `<script module>` exports.
- `bun --hot` runs the whole program again. A change to a `.svelte.ts` module, or to what a
  `<script module>` exports, still needs a restart.
- Vite swaps the components that import the file. If something else imports it, Vite runs the
  program again. After a mistake in such a file, restart Vite.

Before the program runs again, its apps end and the terminal is restored. Timers and servers you
started outside components keep running, so stop them on the renderer's `"destroy"` event.

The `vite` command only serves files, so to use Vite in development, start the app from a script:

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

Ctrl+C ends the app. Press it again to end Vite or `bun --hot`.

### Plugins loaded at run time

Plugins must use the app's own copy of Svelte. If your app runs from its source files, this works
without any setup. If it is bundled, call `shareRuntimeModules()` from
`@sohedra/svelte-opentui/runtime-modules` before you load the first plugin. Pass it any other
modules the plugins import. If the plugins are `.svelte` files, also import the loader, `/node` or
`/bun`:

```ts
import "@sohedra/svelte-opentui/node";
import * as openTuiKeymap from "@opentui/keymap";
import * as keymap from "@sohedra/svelte-opentui/keymap";
import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

shareRuntimeModules({ "@opentui/keymap": openTuiKeymap, "@sohedra/svelte-opentui/keymap": keymap });
```

### Standalone executables

On Bun, use a script that calls `Bun.build` with `compile`. The `bun build --compile` command
doesn't accept plugins.

For a [Node.js executable](https://nodejs.org/api/single-executable-applications.html):

1. Build the app, then bundle the output once more with `bun build dist/main.js --target=node`,
   because the plugins leave `@opentui/core` out of the bundle.
2. Include OpenTUI's native files in the executable and unpack them before the app starts, as
   [OpenTUI's guide](https://opentui.com/docs/reference/standalone-executables) shows.
3. In the executable's startup code, rename the imports from Node.js. The bundle imports the same
   names.

### Grammars

Importing a grammar for `addDefaultParsers` `with { type: "file" }` works only on Bun. On Node.js,
pass its path, `fileURLToPath(new URL("./grammar.wasm", import.meta.url))`. If you bundle the app,
copy the grammar files next to the bundle.

## Differences from the web

- There is no CSS. `<style>`, `class` and `style` are errors. Every option is a prop, and you can
  share a set of them by spreading an object: `<box {...card} />`.
- `bind:value` doesn't work on elements, because Svelte's custom renderers don't support it. Use
  `value` with `onInput`.
- `<textarea>` takes only an `initialValue`, and its events don't include the text. Read
  `element.renderable.plainText`, and write with `setText`.
- `transition:`, `animate:`, `{@html}` and `<svelte:window>` are not available.
- White space next to a `<br>` is removed, except when the `<br>` ends a block. There, write
  `{/each}` and the text after it without a space between them.
- Option names are case-sensitive, as in `flexDirection`. Your editor shows them in lower case on
  hover, because Svelte's language tools treat them as HTML attributes.
- Some options, such as `buffered`, are read only when the element is created. Changing one is an
  error, so put the element in a `{#key}`.
- An element's `renderable` can be replaced by another object, so don't hold on to it. This happens
  when `<text content>`, `<select font>` or `<diff diff>` becomes `undefined`, and when a `<Portal>`
  around the element had to wait for its target.
