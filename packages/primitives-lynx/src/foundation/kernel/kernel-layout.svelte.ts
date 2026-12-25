// What Lynx pushes about layout, kept so placement can read it at once: a `layoutchange` gives an
// element's box in page coordinates, and nothing else does on the background thread without waiting.
import { systemInfo, type LynxElement, type LynxLayoutChangeEvent } from "@sohedra/svelte-lynx";
import { SvelteMap } from "svelte/reactivity";

import type { PageFacts, PageRect } from "./kernel-types.js";

/** The last box Lynx reported for each element; reactive, so placement follows a new report. */
export const layout = new SvelteMap<LynxElement, PageRect>();

/** A `layoutchange` handler that keeps the element's box. */
export function keepLayout(event: LynxLayoutChangeEvent): void {
	const { left, top, width, height } = event.detail;
	const known = layout.get(event.currentTarget);
	// Lynx reports a box again after any style write; an unchanged one must not place again.
	if (known?.x === left && known.y === top && known.width === width && known.height === height) {
		return;
	}
	layout.set(event.currentTarget, { x: left, y: top, width, height });
}

// On iOS a new element's first report leaves its transform out and the later ones don't: a 12px
// arrow turned 45° reads 17px, off centre. One kept mounted while hidden reads 17px at once.
/** @workaround layoutchange-transform kind=lynx-bug delete-when="every layoutchange on iOS leaves the element's own transform out" */
/** A `layoutchange` handler for an element users transform: on iOS it keeps the first box only. */
export function keepUntransformedLayout(event: LynxLayoutChangeEvent): void {
	if (systemInfo.platform === "iOS" && layout.get(event.currentTarget)?.width) return;
	keepLayout(event);
}

/** The page's root and its size, from its own `layoutchange`. */
export const page: PageFacts = $state({ element: null, width: 0, height: 0, scrolls: 0 });

/** The page's `layoutchange` handler: popups are kept inside the page's size. */
export function keepPage(event: LynxLayoutChangeEvent): void {
	page.element = event.currentTarget;
	page.width = event.detail.width;
	page.height = event.detail.height;
	keepLayout(event);
}

/** The page's `scroll` handler: whatever was placed against the screen is placed again. */
export function keepScroll(): void {
	page.scrolls++;
}
