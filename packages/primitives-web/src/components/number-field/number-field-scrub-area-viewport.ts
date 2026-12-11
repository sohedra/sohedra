// Where NumberField.ScrubArea's virtual cursor may go, and how it is placed.
import { ownerWindow } from "../../foundation/kernel/index.js";
import type { ScrubViewportRect } from "./number-field-types.js";

/** The bounds the virtual cursor wraps within: around the area, or the visual viewport. */
export function getViewportRect(
	teleportDistance: number | undefined,
	area: Element,
): ScrubViewportRect {
	const win = ownerWindow(area);
	if (teleportDistance != null) {
		const rect = area.getBoundingClientRect();
		return {
			left: rect.left - teleportDistance / 2,
			top: rect.top - teleportDistance / 2,
			right: rect.right + teleportDistance / 2,
			bottom: rect.bottom + teleportDistance / 2,
		};
	}
	const viewport = win.visualViewport;
	if (viewport) {
		return {
			left: viewport.offsetLeft,
			top: viewport.offsetTop,
			right: viewport.offsetLeft + viewport.width,
			bottom: viewport.offsetTop + viewport.height,
		};
	}
	return {
		left: 0,
		top: 0,
		right: win.document.documentElement.clientWidth,
		bottom: win.document.documentElement.clientHeight,
	};
}

/** Places the virtual cursor, matching the OS cursor, which doesn't scale on pinch-zoom. */
export function placeCursor(cursor: HTMLElement, x: number, y: number): void {
	const scale = ownerWindow(cursor).visualViewport?.scale ?? 1;
	cursor.style.transform = `translate3d(${x}px,${y}px,0) scale(${1 / scale})`;
}
