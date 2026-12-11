// Hides what is outside an open popup: from assistive technology (`aria-hidden`, for a popup that
// traps focus) and from outside-press dismissal (the inert marker, always).

import { activeElement, contains, ownerDocument } from "../kernel/index.js";
import { markOthers } from "./focus-mark-others.js";
import { PORTAL_ATTRIBUTE } from "./focus-markers.js";
import type { OutsideMarking, MarkOutsideOptions } from "./focus-types.js";

/** The portal of another popup that holds focus, if any. */
export function focusedOtherPortal(positioner: Element): Element | null {
	const portal = activeElement(ownerDocument(positioner))?.closest(`[${PORTAL_ATTRIBUTE}]`);
	return portal && !contains(portal, positioner) ? portal : null;
}

/**
 * Marks everything outside `positioner`, except that another popup's portal holding focus is
 * never `aria-hidden` (hiding focused content is an accessibility error). The inert marker still
 * covers that portal, since outside-press dismissal reads the marker.
 */
export function markOutside(positioner: Element, options: MarkOutsideOptions): OutsideMarking {
	const { portalNode, exposed, ariaHidden } = options;
	// Don't hide portals nested in the parent portal.
	const portalNodes = Array.from(portalNode?.querySelectorAll(`[${PORTAL_ATTRIBUTE}]`) || []);
	const insideElements = [positioner, ...portalNodes, ...exposed];
	const hide = (focusedPortal: Element | null) =>
		markOthers(focusedPortal ? [...insideElements, focusedPortal] : insideElements, {
			ariaHidden,
			mark: false,
		});
	let exempt = focusedOtherPortal(positioner);
	let ariaHiddenCleanup = hide(exempt);
	const markerCleanup = markOthers([positioner, ...portalNodes]);
	return {
		get exempt() {
			return exempt;
		},
		hideAround(focusedPortal) {
			ariaHiddenCleanup();
			exempt = focusedPortal;
			ariaHiddenCleanup = hide(focusedPortal);
		},
		undo() {
			markerCleanup();
			ariaHiddenCleanup();
		},
	};
}
