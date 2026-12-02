import type { DrawerTouchMoveTrack } from "@sohedra/primitives-core/drawer";
// What Drawer.Viewport reads about a touch or press: swipe-ignore and Drawer.Content targets, a
// text selection the touch would extend, a range input, and the touch's scroll containers.
import type { Point } from "@sohedra/primitives-core/foundation/kernel";

import {
	findScrollableTouchTarget,
	type ScrollAxis,
	SWIPE_IGNORE_ATTRIBUTE,
} from "../../foundation/gesture/index.js";
import {
	activeElement,
	closest,
	contains,
	isElement,
	ownerWindow,
} from "../../foundation/kernel/index.js";
import { DRAWER_CONTENT_ATTRIBUTE } from "./drawer-attributes.js";

const SWIPE_IGNORE_SELECTOR = `[${SWIPE_IGNORE_ATTRIBUTE}]`;
const DRAWER_CONTENT_SELECTOR = `[${DRAWER_CONTENT_ATTRIBUTE}]`;
/** Elements that hand touch drags along one axis to themselves. */
const AXIS_SWIPE_IGNORE_SELECTORS: Readonly<Record<ScrollAxis, string>> = {
	horizontal: `[${SWIPE_IGNORE_ATTRIBUTE}="x"]`,
	vertical: `[${SWIPE_IGNORE_ATTRIBUTE}="y"]`,
};

/** A touch on the Viewport, from its start. */
export interface DrawerTouchTrack extends DrawerTouchMoveTrack {
	/** Whether it started inside the popup (a swipe may start after it leaves). */
	readonly startedInPopup: boolean;
	/** The scroll container the touch would scroll along the drawer's axis. */
	readonly scrollTarget: HTMLElement | null;
}

/** Whether a press on `target` never starts a pointer swipe: swipe-ignored or Drawer.Content. */
export function isPointerSwipeIgnored(target: Element | null): boolean {
	return (
		closest(target, SWIPE_IGNORE_SELECTOR) != null ||
		closest(target, DRAWER_CONTENT_SELECTOR) != null
	);
}

/**
 * Whether a touch on `target` never swipes: any swipe-ignore value but the cross axis's (a
 * cross-axis element is arbitrated like a cross-axis scroller).
 */
export function isTouchSwipeIgnored(target: Element | null, crossAxis: ScrollAxis): boolean {
	return (
		closest(target, `${SWIPE_IGNORE_SELECTOR}:not(${AXIS_SWIPE_IGNORE_SELECTORS[crossAxis]})`) !=
		null
	);
}

/**
 * The state of a touch that starts at `point` on `target`: its scroll container along the
 * drawer's axis (a swipe from it waits for its scroll edge), and whether something on the cross
 * axis competes for it.
 */
export function startTouchState(
	point: Point,
	target: Element,
	elementAtPoint: Element | null,
	root: HTMLElement,
	popup: Element | null,
	axes: { readonly axis: ScrollAxis; readonly crossAxis: ScrollAxis },
	atSwipeStartEdge: (scrollTarget: HTMLElement) => boolean,
): DrawerTouchTrack {
	const scrollTarget = findScrollableTouchTarget(target, root, axes.axis);
	const hasCrossAxisGestureTarget =
		findScrollableTouchTarget(target, root, axes.crossAxis) != null ||
		closest(elementAtPoint, AXIS_SWIPE_IGNORE_SELECTORS[axes.crossAxis]) != null;
	return {
		start: point,
		last: point,
		startedInPopup: contains(popup, elementAtPoint),
		scrollTarget,
		hasCrossAxisGestureTarget,
		allowSwipe: scrollTarget && !atSwipeStartEdge(scrollTarget) ? false : null,
		preserveNativeCrossAxisScroll: false,
		drawerAxisAttributed: false,
	};
}

function isTextSelectionControl(target: Element): target is HTMLInputElement | HTMLTextAreaElement {
	return target.tagName === "INPUT" || target.tagName === "TEXTAREA";
}

function selectionElement(node: Node | null): Element | null {
	return isElement(node) ? node : (node?.parentElement ?? null);
}

/** Whether the selection inside `root` is a range a touch would extend (it doesn't swipe). */
export function shouldIgnoreSwipeForTextSelection(doc: Document, root: HTMLElement): boolean {
	const active = activeElement(doc);
	if (active && contains(root, active) && isTextSelectionControl(active)) {
		const { selectionStart, selectionEnd } = active;
		if (selectionStart != null && selectionEnd != null && selectionStart < selectionEnd) {
			return true;
		}
	}
	const selection = doc.getSelection?.();
	if (!selection || selection.isCollapsed) {
		return false;
	}
	return (
		selection.containsNode(root, true) ||
		contains(root, selectionElement(selection.anchorNode)) ||
		contains(root, selectionElement(selection.focusNode))
	);
}

/** Clears a text selection inside `popup`, so a mouse swipe doesn't drag it along. */
export function clearSelectionInside(popup: HTMLElement | null): void {
	const selection = popup?.ownerDocument.getSelection?.();
	if (!popup || !selection || selection.isCollapsed) {
		return;
	}
	if (
		contains(popup, selectionElement(selection.anchorNode)) ||
		contains(popup, selectionElement(selection.focusNode))
	) {
		selection.removeAllRanges();
	}
}

/** Whether a touch event went through a range input (its thumb drags, not the drawer). */
export function isTouchOnRangeInput(event: TouchEvent, root: Element): boolean {
	const win = ownerWindow(root);
	return event
		.composedPath()
		.some((target) => target instanceof win.HTMLInputElement && target.type === "range");
}
