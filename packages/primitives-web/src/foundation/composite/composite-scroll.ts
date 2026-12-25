import type { MoveAxes } from "@sohedra/primitives-core/foundation/move";

import {
	getComputedStyle,
	getParentNode,
	isHTMLElement,
	isLastTraversableNode,
} from "../kernel/index.js";

function getCumulativeOffset(element: HTMLElement) {
	let left = 0;
	let top = 0;
	let current: HTMLElement | null = element;
	while (current != null) {
		left += current.offsetLeft;
		top += current.offsetTop;
		const offsetParent = current.offsetParent as HTMLElement | null;
		if (offsetParent != null) {
			left += offsetParent.clientLeft;
			top += offsetParent.clientTop;
		}
		current = offsetParent;
	}
	return { left, top };
}

/**
 * The element's layout offset within `ancestor`: immune to transforms, but whole pixels. The
 * scroll of containers between them is subtracted (scrolling moves the element on screen, not in
 * layout); the ancestor's own scroll isn't.
 */
export function getLayoutOffset(element: HTMLElement, ancestor: HTMLElement) {
	const elementOffset = getCumulativeOffset(element);
	const ancestorOffset = getCumulativeOffset(ancestor);
	let left = elementOffset.left - ancestorOffset.left - ancestor.clientLeft;
	let top = elementOffset.top - ancestorOffset.top - ancestor.clientTop;
	let node: Node | null = getParentNode(element);
	while (isHTMLElement(node) && node !== ancestor && !isLastTraversableNode(node)) {
		left -= node.scrollLeft;
		top -= node.scrollTop;
		node = getParentNode(node);
	}
	return { left, top };
}

function getStyles(element: HTMLElement) {
	const styles = getComputedStyle(element);
	return {
		scrollMarginTop: parseFloat(styles.scrollMarginTop) || 0,
		scrollMarginRight: parseFloat(styles.scrollMarginRight) || 0,
		scrollMarginBottom: parseFloat(styles.scrollMarginBottom) || 0,
		scrollMarginLeft: parseFloat(styles.scrollMarginLeft) || 0,
		scrollPaddingTop: parseFloat(styles.scrollPaddingTop) || 0,
		scrollPaddingRight: parseFloat(styles.scrollPaddingRight) || 0,
		scrollPaddingBottom: parseFloat(styles.scrollPaddingBottom) || 0,
		scrollPaddingLeft: parseFloat(styles.scrollPaddingLeft) || 0,
	};
}

/**
 * Scrolls `scrollContainer` just enough to show `element` along the items' orientation, honoring
 * the container's scroll padding and the element's scroll margin.
 */
export function scrollIntoViewIfNeeded(
	scrollContainer: HTMLElement | null,
	element: HTMLElement | null,
	rtl: boolean,
	orientation: MoveAxes,
): void {
	if (!scrollContainer || !element || !element.scrollTo) {
		return;
	}
	let targetX = scrollContainer.scrollLeft;
	let targetY = scrollContainer.scrollTop;
	const isOverflowingX = scrollContainer.clientWidth < scrollContainer.scrollWidth;
	const isOverflowingY = scrollContainer.clientHeight < scrollContainer.scrollHeight;

	if (isOverflowingX && orientation !== "vertical") {
		const offsetLeft = getLayoutOffset(element, scrollContainer).left;
		const container = getStyles(scrollContainer);
		const item = getStyles(element);
		// Aligns the right edges when the item overflows on the right.
		const overflowsRight =
			offsetLeft + element.offsetWidth + item.scrollMarginRight >
			scrollContainer.scrollLeft + scrollContainer.clientWidth - container.scrollPaddingRight;
		const rightTarget =
			offsetLeft +
			element.offsetWidth +
			item.scrollMarginRight -
			scrollContainer.clientWidth +
			container.scrollPaddingRight;
		// Aligns the left edges when the item overflows on the left.
		const overflowsLeft =
			offsetLeft - item.scrollMarginLeft < scrollContainer.scrollLeft + container.scrollPaddingLeft;
		const leftTarget = offsetLeft - item.scrollMarginLeft - container.scrollPaddingLeft;
		// In right-to-left text, the left edge is checked first.
		if (!rtl) {
			if (overflowsRight) {
				targetX = rightTarget;
			} else if (overflowsLeft) {
				targetX = leftTarget;
			}
		} else if (overflowsLeft) {
			targetX = leftTarget;
		} else if (overflowsRight) {
			targetX = rightTarget;
		}
	}

	if (isOverflowingY && orientation !== "horizontal") {
		const offsetTop = getLayoutOffset(element, scrollContainer).top;
		const container = getStyles(scrollContainer);
		const item = getStyles(element);
		if (offsetTop - item.scrollMarginTop < scrollContainer.scrollTop + container.scrollPaddingTop) {
			targetY = offsetTop - item.scrollMarginTop - container.scrollPaddingTop;
		} else if (
			offsetTop + element.offsetHeight + item.scrollMarginBottom >
			scrollContainer.scrollTop + scrollContainer.clientHeight - container.scrollPaddingBottom
		) {
			targetY =
				offsetTop +
				element.offsetHeight +
				item.scrollMarginBottom -
				scrollContainer.clientHeight +
				container.scrollPaddingBottom;
		}
	}

	scrollContainer.scrollTo({ left: targetX, top: targetY, behavior: "auto" });
}
