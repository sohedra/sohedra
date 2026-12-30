import type { LynxElement } from "@sohedra/svelte-lynx";

import { isShown } from "../kernel/index.js";

interface TabStop {
	readonly element: LynxElement;
	readonly isTabStop: () => boolean;
}

/** What each control on the page says of itself: Lynx has no tab stops, and tells of no attribute. */
const tabStops = new Set<TabStop>();

/**
 * Notes a control, with whether Tab would stop at it now in a browser. One that is several parts at once
 * is a stop when each says so. Returns what forgets it.
 */
export function attachTabStop(element: LynxElement, isTabStop: () => boolean): () => void {
	const stop = { element, isTabStop };
	tabStops.add(stop);
	return () => void tabStops.delete(stop);
}

/** The first tab stop in `container`: a control, or a text field, the app's own `<input>` too. */
export async function firstTabStop(container: LynxElement): Promise<LynxElement | null> {
	const fields = await container.querySelectorAll("input,textarea");
	const controls = [...tabStops].filter(({ element }) => container.contains(element));
	const skipped = new Set(
		controls.filter(({ isTabStop }) => !isTabStop()).map(({ element }) => element),
	);
	const stops = [...controls.map(({ element }) => element), ...fields].filter(
		(element) => !skipped.has(element) && isShown(element),
	);
	return stops.sort((a, b) => a.compareOrder(b))[0] ?? null;
}
