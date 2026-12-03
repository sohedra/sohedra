// The names the build and both threads agree on, each spelled once.

/** The two threads a Lynx page runs on. */
export type Thread = "background" | "main-thread";

/** The prefix of attributes whose value runs on the main thread: `main-thread:ontap`, `main-thread:ref`. */
export const MAIN_THREAD_PREFIX = "main-thread:";

/** The elements whose children may be text: a text node is a `raw-text` element only inside one. */
export const TEXT_CONTAINERS: ReadonlySet<string> = new Set([
	"text",
	"inline-text",
	"x-text",
	"x-inline-text",
]);

/** The package's name, which compiled code and the build name its entries with. */
export const PACKAGE_NAME = "@sohedra/lynx";

/** The module Svelte's compiler imports as each component's custom renderer. */
export const RENDERER_ENTRY: string = `${PACKAGE_NAME}/internal/renderer`;

/**
 * The attribute that defers a `<list-item>`'s contents until Lynx first asks for the row. The
 * renderer never sends it; the first frame's markup keeps it, and the main thread reads it there.
 */
export const DEFER = "defer";

/**
 * The attribute the build gives a deferred `<list-item>` on the background, whose value is the
 * row's state: the renderer takes it and sends nothing.
 */
export const DEFERRED_ROW = "sohedra-lynx-row";

/**
 * The `data-*` attribute that holds, in a development build, where in a component Svelte made an
 * element (`src/App.svelte:12:4`), for Lynx's DevTool. Lynx keeps it in the dataset, which leaves a
 * view layout-only where an attribute would not.
 */
export const SOURCE_ATTRIBUTE = "data-svelte-source";

/** The `custom-list-name` of Lynx's list that takes a cell after `componentAtIndex` returns. */
export const ASYNC_LIST = "list-container";

/**
 * The registry key of the symbol under which a test run hangs a component's first-frame copy on the
 * component, for `render` from `@sohedra/lynx/testing` to draw its first frame with.
 */
export const FIRST_FRAME_COPY_KEY = "@sohedra/lynx:first-frame-copy";

/** The global where a page's main-thread copy records how to draw its first frame. */
export const FIRST_FRAME_GLOBAL = "__sohedraLynxFirstFrame";

/**
 * Background to main thread: the main thread's global function that
 * `lynx.getNativeApp().callLepusMethod` calls with each patch.
 */
export const PATCH_METHOD = "sohedraLynxPatch";

/**
 * Background to main thread: the main thread's global function that `callLepusMethod` calls with
 * `{ url }` to prepare a lazy bundle the background loaded, its main-thread code and its styles.
 * The engine's callback is the answer. A bundle is prepared for the life of the view, not of a
 * page, so this carries no page and no reload drops it.
 */
export const LAZY_BUNDLE_METHOD = "sohedraLynxPrepareLazyBundle";

/** The params of the main thread's lazy-bundle function. */
export interface LazyBundleParams {
	url: string;
}

/**
 * Main thread to background: the types of the events `lynx.getJSContext().dispatchEvent` sends.
 * Lynx's DevTool counts these events per type and warns about a type sent too often, so what the
 * background is asked to run at the rate of input (events and calls) and what answers or reports
 * back (replies, releases and errors) each have their own.
 */
export const TO_BACKGROUND = {
	events: "@sohedra/lynx:events",
	replies: "@sohedra/lynx:replies",
} as const;

/**
 * The prefix of `$props.id()`'s ids on both threads: Svelte's server gives `lynx-s1`, `lynx-s2`… in
 * the order the components render, and the background's client runtime gives the same. A branch
 * only one thread renders counts its own: `lynx-b1`… for the background's, `lynx-m1`… for the main
 * thread's.
 */
export const PROPS_ID_PREFIX = "lynx";

/** An id of `$props.id()` in a value, as hydration finds it. */
export const PROPS_ID: RegExp = /\blynx-[sbm]\d+\b/g;
