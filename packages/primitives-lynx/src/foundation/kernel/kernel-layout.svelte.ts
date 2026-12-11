// What Lynx pushes about layout, kept so placement can read it at once: a `layoutchange` gives an
// element's box in page coordinates, and nothing else does on the background thread without waiting.
import type { LynxLayoutChangeEvent, LynxNode } from "@sohedra/lynx/elements";
import { SvelteMap } from "svelte/reactivity";

import type { PageRect } from "./kernel-types.js";

/** The last box Lynx reported for each element; reactive, so placement follows a new report. */
export const layout = new SvelteMap<LynxNode, PageRect>();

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

/** The page's size, from the page's own `layoutchange`, and how many times it has scrolled. */
export const page = $state({ width: 0, height: 0, scrolls: 0 });

/** The page's `layoutchange` handler: popups are kept inside the page's size. */
export function keepPage(event: LynxLayoutChangeEvent): void {
	page.width = event.detail.width;
	page.height = event.detail.height;
	keepLayout(event);
}

/** The page's `scroll` handler: whatever was placed against the screen is placed again. */
export function keepScroll(): void {
	page.scrolls++;
}
