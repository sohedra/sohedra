import type { LynxElement } from "@sohedra/svelte-lynx";

import { lynxFocusRecord } from "./kernel-platform.js";

/** The parts on the page that hide at times, each with whether it does now. */
const hiding = new Map<LynxElement, () => boolean>();
/** The parts that have left the page. */
const gone = new WeakSet<LynxElement>();

/** Keeps `element`, a part's, for `isShown` while it is attached: `isHidden` says whether it hides now. */
export function trackShown(element: LynxElement, isHidden: (() => boolean) | null): () => void {
	gone.delete(element);
	if (isHidden) {
		hiding.set(element, isHidden);
	}
	return () => {
		hiding.delete(element);
		gone.add(element);
		// Lynx tells nobody that an element took the focus along.
		if (lynxFocusRecord.element === element) {
			lynxFocusRecord.moved({ element: null, visible: false });
		}
	};
}

/** Whether `element` is on the page and nothing hides it, as far as the parts tell: Lynx tells neither. */
export function isShown(element: LynxElement): boolean {
	return (
		!gone.has(element) &&
		![...hiding].some(([part, isHidden]) => isHidden() && part.contains(element))
	);
}
