import type { ScrollMetrics } from "@sohedra/primitives-core/foundation/gesture";

import {
	getComputedStyle,
	getParentNode,
	isElement,
	isHTMLElement,
	isLastTraversableNode,
} from "../kernel/index.js";
import type { ScrollableOptions, ScrollAxis } from "./gesture-types.js";

/**
 * Whether an element scrolls along `axis`: its overflow allows it and its content overflows. With
 * `allowOverflowIntent`, a container that would scroll once space is added (keyboard scroll
 * slack) counts, as long as it has a size on that axis.
 */
function isScrollable(
	element: HTMLElement,
	axis: ScrollAxis,
	{ allowOverflowIntent = false }: ScrollableOptions = {},
): boolean {
	const style = getComputedStyle(element);
	const overflow = axis === "vertical" ? style.overflowY : style.overflowX;
	if (overflow !== "auto" && overflow !== "scroll") {
		return false;
	}
	if (axis === "vertical") {
		return allowOverflowIntent
			? element.clientHeight > 0
			: element.scrollHeight > element.clientHeight;
	}
	return allowOverflowIntent ? element.clientWidth > 0 : element.scrollWidth > element.clientWidth;
}

/**
 * The nearest element from `target` up to (not including) `root` that scrolls along `axis`,
 * crossing shadow boundaries.
 */
export function findScrollableAncestor(
	target: EventTarget | null,
	root: HTMLElement,
	axis: ScrollAxis,
	options: ScrollableOptions = {},
): HTMLElement | null {
	let node: unknown = target;
	while (isElement(node) && node !== root && !isLastTraversableNode(node)) {
		if (isHTMLElement(node) && isScrollable(node, axis, options)) {
			return node;
		}
		node = getParentNode(node);
	}
	return null;
}

/** The scroll container a touch on `target` would scroll along `axis`: an ancestor, or `root`. */
export function findScrollableTouchTarget(
	target: EventTarget | null,
	root: HTMLElement,
	axis: ScrollAxis = "vertical",
	options: ScrollableOptions = {},
): HTMLElement | null {
	return (
		findScrollableAncestor(target, root, axis, options) ??
		(isScrollable(root, axis, options) ? root : null)
	);
}

/** How far a container is scrolled along `axis` from its top or left edge, and how far it can be. */
export function getScrollMetrics(element: HTMLElement, axis: ScrollAxis): ScrollMetrics {
	if (axis === "vertical") {
		return {
			offset: element.scrollTop,
			max: Math.max(0, element.scrollHeight - element.clientHeight),
		};
	}
	const max = Math.max(0, element.scrollWidth - element.clientWidth);
	const style = getComputedStyle(element);
	const reversed = style.flexDirection === "row-reverse" && style.display.includes("flex");
	// Such a container counts `scrollLeft` from 0 at its right edge down to `-max` at its left.
	const originOnRight = (style.direction === "rtl") !== reversed;
	const { scrollLeft } = element;
	let fromOrigin = originOnRight ? -scrollLeft : scrollLeft;
	// At a fractional zoom, the far edge can sit just under 2px short of the rounded range.
	if (fromOrigin > 0 && max - Math.ceil(fromOrigin) <= 1) {
		fromOrigin = max;
	}
	return { offset: originOnRight ? max - fromOrigin : fromOrigin, max };
}

/**
 * The element at a point of `root` (a document or a shadow root, so shadow content isn't
 * retargeted to its host), or `null` when the root can't hit-test.
 */
export function getElementAtPoint(
	root: Node | null | undefined,
	x: number,
	y: number,
): Element | null {
	const hitTestRoot = root as (Node & Partial<Pick<Document, "elementFromPoint">>) | null;
	return typeof hitTestRoot?.elementFromPoint === "function"
		? hitTestRoot.elementFromPoint(x, y)
		: null;
}
