/** Where the binding's own code touches Svelte: its compiler, its internals or its source files. */
export type ContractProgram = "build" | "runtime";

/** One place the binding rests on the pinned Svelte build. */
export interface ContractRow {
	/** A stable name in kebab-case; the contract test's check for this row carries it. */
	readonly id: string;
	/** `build` runs in Node, when an app is built; `runtime` runs on a Lynx thread. */
	readonly program: ContractProgram;
	/** The file of the Svelte package the row rests on, relative to the package's folder. */
	readonly file: string;
	/** Text the file must contain: the line, export or name the binding looks for. */
	readonly anchor: string;
	/** What the binding relies on, as a statement that is true of the pinned build. */
	readonly reliesOn: string;
	/** The module that holds the row's check, relative to the binding's folder. */
	readonly test: string;
}

const SOURCE = "tests/contract/svelte/checks-source.ts";
const COMPILER = "tests/contract/svelte/checks-compiler.ts";
const RUNTIME = "tests/contract/svelte/checks-runtime.ts";

/**
 * Every place the binding touches Svelte's internals, with the check that tells an upgrade what to
 * revisit. `tests/contract/svelte/svelte-contract.test.ts` walks it: a row without a check fails.
 */
export const SVELTE_CONTRACT: readonly ContractRow[] = [
	// How components are compiled and what comes out
	{
		id: "custom-renderer-compile-options",
		program: "build",
		file: "src/compiler/validate-options.js",
		anchor: "customRenderer: validator(",
		reliesOn:
			"`experimental.customRenderer`, `fragments: 'tree'` and `css: 'external'` are compile options, and a component compiles to a template built with `$.from_tree`; the renderer is named by its package's specifier, since Svelte refuses a relative path",
		test: COMPILER,
	},
	{
		id: "custom-renderer-flag-import",
		program: "build",
		file: "package.json",
		anchor: '"./internal/flags/custom-renderer"',
		reliesOn:
			"a component compiled for a custom renderer imports `svelte/internal/flags/custom-renderer`, which turns Svelte's renderer code on as it loads under the `browser` or `svelte-custom-renderer` condition and throws without either: the background resolves with `browser`, and Node runs the contract tests with the other",
		test: COMPILER,
	},
	{
		id: "internal-import-specifiers",
		program: "build",
		file: "src/compiler/phases/3-transform/client/transform-client.js",
		anchor: "svelte/internal/client",
		reliesOn:
			"compiled components import `svelte/internal/client` (background) and `svelte/internal/server` (main thread) as plain strings, which the build points at its own modules",
		test: COMPILER,
	},
	{
		id: "no-init-operations",
		program: "build",
		file: "src/internal/init-operations.js",
		anchor: "init_operations",
		reliesOn:
			"a component compiled for a custom renderer never imports the DOM's operations module",
		test: COMPILER,
	},
	{
		id: "hot-reload-footer",
		program: "build",
		file: "src/compiler/phases/3-transform/client/transform-client.js",
		anchor: "import.meta.hot.accept",
		reliesOn:
			"`hmr: true` ends a component with the exact `import.meta.hot` footer that the build rewrites for a bundler that is not Vite",
		test: COMPILER,
	},
	{
		id: "dev-element-places",
		program: "build",
		file: "src/compiler/phases/3-transform/client/transform-template/index.js",
		anchor: "'$.add_locations',",
		reliesOn:
			"a development build passes `$.add_locations` its template's element places as the last argument, a list of `[line, column, children]` counted from 1 and 0 in the text it compiled, which the build moves back to the component as written",
		test: COMPILER,
	},
	{
		id: "dev-svelte-element-place",
		program: "build",
		file: "src/compiler/phases/3-transform/client/visitors/SvelteElement.js",
		anchor: "const location = dev && locator(node.start);",
		reliesOn:
			"a development build passes `$.element` the place of a `<svelte:element>` as the last argument, `[line, column]`, counted like a template's, which the build moves back the same way",
		test: COMPILER,
	},
	{
		id: "template-node-shapes",
		program: "build",
		file: "src/compiler/phases/1-parse/read/options.js",
		anchor: "customRenderer",
		reliesOn:
			"the parsed template has `RegularElement`, `SvelteElement`, `Attribute` (a bare one has the value `true`, a shorthand starts at its `{`), `SpreadAttribute`, `ExpressionTag`, `ConstTag`, `EachBlock` (with its key expression and body) and `SvelteBoundary` nodes, `<svelte:options>` attributes in `options.attributes`, a script's program with positions in the whole component, and `ImportExpression` in scripts",
		test: COMPILER,
	},
	{
		id: "const-tag-places",
		program: "build",
		file: "src/compiler/phases/2-analyze/visitors/ConstTag.js",
		anchor: "e.const_tag_invalid_placement(node);",
		reliesOn:
			"a `{@const}` may stand in the fragment of an `{#each}` (`body`, `fallback`), an `{#if}` (`consequent`, `alternate`), a `{#key}`, an `{#await}` (`pending`, `then`, `catch`), a snippet (`body`), a component's children or a `<svelte:boundary>` (`fragment`), and not directly in an element: the build makes each deferred row's state with one",
		test: COMPILER,
	},
	{
		id: "server-drops-handlers-and-effects",
		program: "build",
		file: "src/compiler/phases/3-transform/server/visitors/shared/element.js",
		anchor: "} else if (is_event_attribute(attribute)) {",
		reliesOn:
			"the server output leaves out an element's `on…` attributes and the body of every `$effect`, so the build writes them again for the first frame",
		test: COMPILER,
	},
	{
		id: "attribute-effect-spread",
		program: "runtime",
		file: "src/internal/client/dom/elements/attributes.js",
		anchor: "} else if (current_renderer != null || typeof value !== 'function') {",
		reliesOn:
			"a spread compiles to `$.attribute_effect(element, () => props)`, and a function in a spread reaches the renderer under any name",
		test: COMPILER,
	},
	// What the compiler refuses, and what it crashes on
	{
		id: "options-unrecognised-error",
		program: "build",
		file: "src/compiler/errors.js",
		anchor: "export function options_unrecognised",
		reliesOn:
			"a Svelte without custom renderers fails on `experimental.customRenderer` with the code `options_unrecognised`, which the setup check turns into advice",
		test: COMPILER,
	},
	{
		id: "incompatible-with-custom-renderer-error",
		program: "build",
		file: "src/compiler/errors.js",
		anchor: "export function incompatible_with_custom_renderer",
		reliesOn:
			'each banned feature fails with `incompatible_with_custom_renderer` and a first line of the form "`feature` is not compatible with `customRenderer`", which the binding extends with what exists instead; the `css: \'injected\'` compile option is ignored, so only `<svelte:options css="injected">` fails',
		test: COMPILER,
	},
	{
		id: "supported-features-compile",
		program: "build",
		file: "src/compiler/phases/2-analyze/index.js",
		anchor: "incompatible_with_custom_renderer",
		reliesOn:
			"`{@attach}`, `use:`, `class:`, `style:`, spreads, `<svelte:element>`, `{#await}`, `{#key}`, `<svelte:boundary onerror>` and a boundary's `failed` and `pending` snippets compile under a custom renderer",
		test: COMPILER,
	},
	// Text the build rewrites or reads
	{
		id: "spread-props-setter-anchors",
		program: "build",
		file: "src/internal/client/reactivity/props.js",
		anchor: "return new Proxy({ props }, spread_props_handler);",
		reliesOn:
			"`spread_props` returns that Proxy and `prop()` finds a binding's setter with `get_descriptor(props, key)?.set ??`, each line once; the file imports `get_descriptor` and `is_function`; the Proxy's own `set` walks `target.props` from the last",
		test: SOURCE,
	},
	{
		id: "no-private-brand-checks",
		program: "build",
		file: "src/internal/client/dom/blocks/branches.js",
		anchor: "export class BranchManager {",
		reliesOn:
			"Svelte's source has no `#x in`, which SWC lowers wrong when private fields are properties, as the build makes Svelte's: so that the `this`-capturing arrows in `BranchManager`'s and `Boundary`'s private fields are not WeakMap entries, which PrimJS never frees",
		test: SOURCE,
	},
	{
		id: "valid-tag-name-regex",
		program: "build",
		file: "src/utils.js",
		anchor: "export const REGEX_VALID_TAG_NAME =",
		reliesOn:
			"the tag-name regex is a `/u` regex with one `\\-` in a class, which Lynx's engine refuses, so the build writes it as `\\u002D`",
		test: SOURCE,
	},
	{
		id: "async-hooks-import",
		program: "build",
		file: "src/internal/server/render-context.js",
		anchor: "import('node:async_hooks')",
		reliesOn:
			"only async server rendering loads `node:async_hooks`, by a dynamic import, so the first frame's build leaves it out",
		test: SOURCE,
	},
	{
		id: "crypto-import",
		program: "build",
		file: "src/internal/server/crypto.js",
		anchor: "const obfuscated_import = (module_name) => import(/* @vite-ignore */ module_name);",
		reliesOn:
			"the server's hash helper imports `crypto` through an expression the first frame never runs, which the build keeps quiet",
		test: SOURCE,
	},
	{
		id: "devalue-for-hydratable",
		program: "build",
		file: "src/internal/server/renderer.js",
		anchor: "import * as devalue from 'devalue';",
		reliesOn:
			"the server runtime imports `devalue` only for `hydratable`, here and in `hydratable.js`, and calls only its `uneval`, which a synchronous render never reaches: `hydratable` needs async rendering's context first, and only an async render writes the hydratable block. So the main thread's build points `devalue` at a stand-in that throws",
		test: SOURCE,
	},
	{
		id: "script-parser-ranges",
		program: "build",
		file: "package.json",
		anchor: '"@sveltejs/acorn-typescript"',
		reliesOn:
			"Svelte reads scripts with `acorn` and `@sveltejs/acorn-typescript`, at the ranges the binding depends on, so the build parses a plain module as Svelte parses a component's script",
		test: SOURCE,
	},
	{
		id: "esm-env-from-svelte",
		program: "build",
		file: "package.json",
		anchor: '"esm-env"',
		reliesOn:
			"Svelte depends on `esm-env`, and the build points every bare `esm-env` import at Svelte's own copy, so the app and Svelte read one module and no app installs it",
		test: SOURCE,
	},
	// Names the first frame and the pages rely on
	{
		id: "void-element-names",
		program: "runtime",
		file: "src/utils.js",
		anchor: "const VOID_ELEMENT_NAMES = [",
		reliesOn:
			"Svelte's void elements are the sixteen names the first frame's parser ends at their opening tag",
		test: SOURCE,
	},
	{
		id: "server-runtime-exports",
		program: "runtime",
		file: "src/internal/server/index.js",
		anchor: "export { attr, clsx };",
		reliesOn:
			"`svelte/internal/server` exports `attr`, `attributes` and `css_props`, which the first frame's replacement of the server runtime overrides, and `attributes` keeps a spread's names' case with the flag `ELEMENT_PRESERVE_ATTRIBUTE_CASE` (2); the server reads an element's attributes, a spread's too, in the order written and before its children, so a list's count of initial rows opens in an attribute and its rows count after",
		test: RUNTIME,
	},
	{
		id: "server-block-markers",
		program: "runtime",
		file: "src/compiler/phases/3-transform/server/visitors/IfBlock.js",
		anchor: "prepend_block_marker(final_alternate, `<!--[-1-->`);",
		reliesOn:
			"the server writes an `{#if}`'s branch between `<!--[0-->` (`<!--[1-->`…, `<!--[-1-->` for the else) and `<!--]-->`, the second state of an `{#each}`, an `{#await}` and a `<svelte:boundary>` between `<!--[!-->` and `<!--]-->`, and a component's fragment, an `{#each}` and a `{#key}` between `<!--[-->` and `<!--]-->`: the first frame's parser keeps the branches and their numbers, which hydration pairs with the background's (`if-branch-number`, its other half), and reads through the rest",
		test: SOURCE,
	},
	{
		id: "if-branch-number",
		program: "runtime",
		file: "src/internal/client/dom/blocks/if.js",
		anchor: "fn((fn, key = 0) => {",
		reliesOn:
			"compiled client code calls `$.if(anchor, fn, elseif)`, and `fn` calls its argument at most once a run, with the branch and its number, the one the server writes in the block's marker (none for the first branch, 0; -1 for the else), and calls nothing when no branch is taken; the block's test runs inside `fn`, so a hook it calls speaks while the block records; the branch's nodes go in directly before the anchor inside that call. The background's client runtime replaces `$.if` with Svelte's own that tells hydration the number (`server-block-markers`, its other half). What it is given changed in 5.6.2 (sveltejs/svelte#14549), 5.21.0 (#15250), 5.50.2 (#17662) and 5.53.7 (#17830), the last two with the server's markers. If it can no longer be replaced, the compile step can mark each `{#if}` branch with a template comment both copies keep, which says the same with no Svelte internal",
		test: RUNTIME,
	},
	{
		id: "server-await-block",
		program: "runtime",
		file: "src/internal/server/index.js",
		anchor: "export { await_block as await };",
		reliesOn:
			"the server's `await` writes `<!--[-->` through the renderer it is given when given a promise, and `<!--[!-->` otherwise, and calls the branch it draws, which writes through the renderer the compiled component closes over: the first frame's replacement opens a block given a promise with a mark of its own (`<!--[await-->`), which the first frame's parser keeps",
		test: RUNTIME,
	},
	{
		id: "props-id-order",
		program: "runtime",
		file: "src/internal/server/renderer.js",
		anchor: "this.uid = () =>",
		reliesOn:
			"the server's `$props.id()` gives `<idPrefix>-s1`, `-s2`… in the order the components render, from 1 for each render, and a client component calls `$.props_id()`, which the background's client runtime replaces with the same ids, counted on Svelte's own `globalThis.__svelte.uid`",
		test: SOURCE,
	},
	{
		id: "if-block-branches",
		program: "build",
		file: "src/compiler/phases/1-parse/state/tag.js",
		anchor: "elseif: true,",
		reliesOn:
			"an `{#if}` parses to an `IfBlock` with its `test` and its `consequent` and `alternate` fragments, whose nodes have positions in the component, and an `{:else if}` to an `IfBlock` marked `elseif`, alone in the alternate of the one before: the build wraps a branch only one thread renders by those positions",
		test: COMPILER,
	},
	{
		id: "thread-branch-component",
		program: "runtime",
		file: "src/compiler/phases/3-transform/client/transform-client.js",
		anchor: "component_block.body.unshift(b.const(analysis.props_id, b.call('$.props_id')));",
		reliesOn:
			"a component in markup compiles to a call of its function with its anchor (client) or `$$renderer` (server) and its props, a snippet passed as a prop is a function of that one argument that renders there when called, and a component calls `$.props_id()` first once its renderer is current: so `ThreadBranch`, a plain function, draws its branch at once, and the components in it take their ids while it does",
		test: COMPILER,
	},
	{
		id: "block-first-branch-sync",
		program: "runtime",
		file: "src/internal/client/dom/blocks/branches.js",
		anchor: "branch(() => fn(this.anchor))",
		reliesOn:
			"a client block (`{#if}`, `{#each}`, `{#key}`, `<svelte:boundary>`) draws its first branch inside the call that makes it, as deep as blocks nest: so every component a branch only one thread renders holds starts while `ThreadBranch` marks the branch. An `{#await}` reads its expression inside that call too, and draws the `{:then}` of a value there, so its blocks and the block after it run in template order: the compile step's `{#if}` after an `{#await}` takes the answer of its own",
		test: RUNTIME,
	},
	{
		id: "server-render-global",
		program: "runtime",
		file: "src/internal/server/renderer.js",
		anchor: "const head = new Renderer(this.global, this);",
		reliesOn:
			"a server render makes one `global` state and gives it to every renderer of that render, so the first frame counts the ids of a branch only one thread renders on `renderer.global`, from the first in each render",
		test: SOURCE,
	},
	{
		id: "server-markup-without-dev",
		program: "build",
		file: "src/compiler/phases/3-transform/server/visitors/RegularElement.js",
		anchor: "'$.push_element',",
		reliesOn:
			"a server render compiled without `dev` writes the same markup, block markers and `$props.id()` ids as one compiled with it, whose additions are checks (`push_element` and `pop_element` around each element, for HTML's nesting rules): so the main thread's copy compiles without `dev`, and the background's development copy hydrates it. The check renders a sample through Svelte's own server runtime; the thread and generated tests, which hydrate such a first frame with a development background, are the broad check",
		test: RUNTIME,
	},
	{
		id: "server-render-await-invalid",
		program: "runtime",
		file: "src/internal/server/errors.js",
		anchor: "export function await_invalid() {",
		reliesOn:
			"reading the `body` of a synchronous render throws an error whose message starts with `await_invalid` when a component awaits outside a `pending` boundary: the page then has no first frame",
		test: RUNTIME,
	},
	// What runs on a thread
	{
		id: "push-renderer",
		program: "runtime",
		file: "src/internal/client/custom-renderer/state.js",
		anchor: "export function pop_renderer(previous)",
		reliesOn:
			"`svelte/internal/client` exports `push_renderer`, which makes a renderer current and returns the one before, and `pop_renderer`, which takes that one back; a compiled component imports its renderer as a default export and makes it current for the time it builds",
		test: RUNTIME,
	},
	{
		id: "component-crossing-check",
		program: "runtime",
		file: "src/internal/client/custom-renderer/cross.js",
		anchor: "export function is_crossing(renderer)",
		reliesOn:
			"a compiled component whose renderer is not the current one crosses into it, which needs the renderer's `embed` or the current one's `host`, and throws without them: the page's renderer has neither, so it must be current wherever a component starts, as `mount` and the components it builds make it",
		test: RUNTIME,
	},
	{
		id: "events-read-current-renderer",
		program: "runtime",
		file: "src/internal/client/dom/elements/events.js",
		anchor: "var is_custom_renderer = current_renderer != null;",
		reliesOn:
			"`on()` reads the current renderer when it is called, to add the listener through it and to run the handler without the DOM's propagation; so the background's `on()`, which makes the page's renderer current around Svelte's, listens through it wherever it is called",
		test: RUNTIME,
	},
	{
		id: "css-props-holder",
		program: "runtime",
		file: "src/compiler/phases/3-transform/client/visitors/shared/component.js",
		anchor: "state.template.push_element('svelte-css-wrapper', node.start, false);",
		reliesOn:
			"a component given `--x` props is wrapped in an element tagged `svelte-css-wrapper` or `g` (`CSS_PROPS_HOLDERS`), with the component inside it: the renderer creates the wrapper as a `<view>`",
		test: COMPILER,
	},
	{
		id: "events-module-exports",
		program: "runtime",
		file: "src/events/index.js",
		anchor: "export { on } from",
		reliesOn:
			"`svelte/events` exports only `on`, so the background's `svelte/events` (`src/svelte/runtime/events.ts`, which the build resolves it to) has all of it",
		test: RUNTIME,
	},
	{
		id: "renderer-cleared-by-async-context",
		program: "runtime",
		file: "src/internal/client/reactivity/async.js",
		anchor: "set_renderer(null);",
		reliesOn:
			"only `unset_context` clears the current renderer, and only an `{#await}` block, async deriveds and an async component's `await` use it: a renderer made current outside effects does not last, so `on()` makes its own current",
		test: SOURCE,
	},
	{
		id: "class-and-style-set-whole",
		program: "runtime",
		file: "src/internal/client/dom/elements/class.js",
		anchor: "(custom_renderers_flag && current_renderer !== null)",
		reliesOn:
			"under a custom renderer, Svelte sets `class` and `style` whole every time their template effect runs, also when only a text of the template changed: the renderer's `unchanged-class-and-style` workaround drops what an element holds already, and goes when this stops",
		test: RUNTIME,
	},
	{
		id: "mount-renderer-option",
		program: "runtime",
		file: "src/internal/client/render.js",
		anchor: "if (custom_renderers_flag && options.renderer) {",
		reliesOn:
			"`mount` takes the renderer as an option once a compiled component's import has turned renderer code on, and without it sets up DOM event delegation, which Lynx has no document for",
		test: RUNTIME,
	},
	{
		id: "mount-renders-whole-tree",
		program: "runtime",
		file: "src/internal/client/render.js",
		anchor: "will be defined because the render effect runs synchronously",
		reliesOn:
			"`mount` draws the tree before it returns, with the first branch of `{#if}`, `{#each}`, `{#key}` and `<svelte:boundary>`, and runs no `$effect` and no attachment until a flush: so the background's first patch, sent once `mount` returns, holds what hydration adopts, and what an effect writes comes after it. `{#await}` given a promise draws its pending branch only in a task it queues, which the flush after `mount` runs: the branch comes in the first patch after the rendered items, and hydration takes the first frame's as a block it may find empty (`server-await-block`). A boundary whose children throw draws its `failed` after `mount` returns too, so it is never among the rendered items",
		test: RUNTIME,
	},
	{
		id: "unmount-synchronous",
		program: "runtime",
		file: "src/internal/client/render.js",
		anchor: "export function unmount(",
		reliesOn:
			"`unmount` takes the component's nodes out before it returns, without awaiting its promise, which a page reload relies on",
		test: RUNTIME,
	},
	{
		id: "dev-element-locations",
		program: "runtime",
		file: "src/internal/client/dev/elements.js",
		anchor: "__svelte_meta",
		reliesOn:
			"a development build gives each element a template makes `__svelte_meta.loc`, its component's file, line and column, which the renderer's warnings name",
		test: RUNTIME,
	},
	{
		id: "dev-error-component-lines",
		program: "runtime",
		file: "src/internal/client/error-handling.js",
		anchor: "[FILENAME].split('/').pop()",
		reliesOn:
			"a development build adds a line `in File.svelte` for each component, innermost first, under the message of an error that leaves an effect, which names the component `onError` hears of",
		test: SOURCE,
	},
	{
		id: "hydration-off-under-renderer",
		program: "runtime",
		file: "src/internal/client/custom-renderer/state.js",
		anchor: "suspended_hydration_at",
		reliesOn:
			"making a renderer current turns Svelte's own hydration off only while it is on, and the way back turns it on again: the background never runs Svelte's `hydrate` (the first frame is adopted on the main thread, and the entry mounts), so the renderer made current around effects, handlers and `on()` never meets it",
		test: RUNTIME,
	},
	// The globals Svelte's runtime reads that Lynx's threads lack, which the binding fills on both
	{
		id: "runtime-reads-event-target",
		program: "runtime",
		file: "src/internal/shared/clone.js",
		anchor: "if (value instanceof EventTarget) {",
		reliesOn:
			"only copying state (`$state.snapshot`, `$inspect`, `{@debug}`) and walking an action's object read the global `EventTarget`, unguarded, which the binding fills on both threads",
		test: SOURCE,
	},
	{
		id: "runtime-reads-structured-clone",
		program: "runtime",
		file: "src/internal/shared/clone.js",
		anchor: "structuredClone(value)",
		reliesOn:
			"only copying state calls the global `structuredClone`, unguarded, for each value that is not an array, a plain object, a `Map` or a `Set`, which the binding fills on both threads",
		test: SOURCE,
	},
	// Svelte's modules that read the window or the DOM when they load
	{
		id: "disclose-version-window-guard",
		program: "runtime",
		file: "src/internal/disclose-version.js",
		anchor: "if (typeof window !== 'undefined') {",
		reliesOn: "every component imports this module, and it touches `window` only where one exists",
		test: SOURCE,
	},
	{
		id: "dom-url-in-src-url-equal",
		program: "build",
		file: "src/internal/client/dom/elements/attributes.js",
		anchor: "function src_url_equal(element_src, url) {",
		reliesOn:
			"the one place the DOM code names `URL` is a function that returns early under a custom renderer, so the build gives it an empty module",
		test: SOURCE,
	},
	{
		id: "urls-named-in-three-files",
		program: "build",
		file: "src/reactivity/url.js",
		anchor: "SvelteURL",
		reliesOn:
			"only three of Svelte's client and shared files name `URL` or `URLSearchParams`: `src_url_equal` and the two URL classes of `svelte/reactivity`, which the background loads for the binding's signal; the main thread resolves `svelte/reactivity` to Svelte's server build, which declares no class",
		test: SOURCE,
	},
	{
		id: "url-class-extends-global",
		program: "build",
		file: "src/reactivity/url.js",
		anchor: "export class SvelteURL extends URL {",
		reliesOn:
			"`SvelteURL` extends the global when its module loads, which `svelte/reactivity` loads for `createSubscriber` too: the background has lynx-core's `URL` and `URLSearchParams` (lynx-core's `index.card.ts` puts them on its global, and Lynx's `js_realm.cc` copies them into a group's page realm), and the main thread resolves `svelte/reactivity` to the server build, which only reads `globalThis.URL`",
		test: SOURCE,
	},
	{
		id: "url-search-params-class-extends-global",
		program: "build",
		file: "src/reactivity/url-search-params.js",
		anchor: "export class SvelteURLSearchParams extends URLSearchParams {",
		reliesOn: "the same, for `SvelteURLSearchParams`",
		test: SOURCE,
	},
	{
		id: "package-declares-no-side-effects",
		program: "build",
		file: "package.json",
		anchor: '"exports"',
		reliesOn:
			"Svelte's package has no `sideEffects` field, so a bundler keeps modules that only declare a class",
		test: SOURCE,
	},
	{
		id: "server-reactivity-reads-globals",
		program: "runtime",
		file: "src/reactivity/index-server.js",
		anchor: "export const SvelteURL = globalThis.URL;",
		reliesOn:
			"the server's `svelte/reactivity` reads `URL` and `URLSearchParams` from `globalThis`, which the main thread's engine lacks, so the binding gives it its own",
		test: SOURCE,
	},
	{
		id: "reactivity-client-exports",
		program: "runtime",
		file: "src/reactivity/index-client.js",
		anchor: "export { createSubscriber } from './create-subscriber.js';",
		reliesOn:
			"`svelte/reactivity` exports `SvelteDate`, `SvelteSet`, `SvelteMap`, `SvelteURL`, `SvelteURLSearchParams`, `MediaQuery` and `createSubscriber`, which the build leaves to the app but for `MediaQuery`",
		test: RUNTIME,
	},
	{
		id: "media-query-calls-match-media",
		program: "build",
		file: "src/reactivity/media-query.js",
		anchor: "const q = typeof window !== 'undefined' ? window.matchMedia(final_query) : null;",
		reliesOn:
			"`MediaQuery` asks `window.matchMedia`, which neither of Lynx's threads has, and without it answers its fallback forever, so the build refuses an import of `MediaQuery`",
		test: SOURCE,
	},
	{
		id: "motion-index-media-query",
		program: "build",
		file: "src/motion/index.js",
		anchor: "export const prefersReducedMotion = /*@__PURE__*/ new MediaQuery(",
		reliesOn:
			"`svelte/motion` makes a `MediaQuery` when it loads, whose answer means nothing on Lynx, so the build refuses any import of the module",
		test: SOURCE,
	},
	{
		id: "spring-source",
		program: "runtime",
		file: "src/motion/spring.js",
		anchor: "export class Spring",
		reliesOn:
			"`Spring` and `spring` live in their own file, which reads no window when it loads: a replacement of `svelte/motion` after the alpha can re-export them",
		test: SOURCE,
	},
	{
		id: "tween-source",
		program: "runtime",
		file: "src/motion/tweened.js",
		anchor: "export class Tween",
		reliesOn: "the same, for `Tween` and `tweened`",
		test: SOURCE,
	},
	{
		id: "window-values",
		program: "build",
		file: "src/reactivity/window/index.js",
		anchor: "#dpr = source(BROWSER ? window.devicePixelRatio : undefined);",
		reliesOn:
			"`svelte/reactivity/window` exports ten values, and makes `devicePixelRatio` as it loads, whose constructor reads `window` and calls `matchMedia` in a browser build, which the background's is: so the build refuses any import of the module",
		test: SOURCE,
	},
	{
		id: "attribute-functions-only-as-events",
		program: "runtime",
		file: "src/internal/client/dom/elements/attributes.js",
		anchor: "} else if (current_renderer != null || typeof value !== 'function') {",
		reliesOn:
			"`set_attributes` passes a function to a custom renderer under any name, and the renderer keeps it on the element without sending it",
		test: SOURCE,
	},
] as const;
