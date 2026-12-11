// The web's watch for core's placement: Floating UI's `autoUpdate`, which places the popup again
// when its anchor or an ancestor scrolls, either resizes, or the anchor's layout shifts.
import { autoUpdate, type ReferenceElement } from "@floating-ui/dom";

/**
 * Calls `update` now and whenever the popup's placement may have changed, until the returned
 * stop. Without `tracking`, only the window's resize places it again.
 */
export function watchPosition(
	anchor: ReferenceElement,
	floating: HTMLElement,
	update: () => void,
	tracking: boolean,
): () => void {
	return autoUpdate(anchor, floating, update, {
		ancestorScroll: tracking,
		elementResize: tracking && typeof ResizeObserver !== "undefined",
		layoutShift: tracking && typeof IntersectionObserver !== "undefined",
	});
}
