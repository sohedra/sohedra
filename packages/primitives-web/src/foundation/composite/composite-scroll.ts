import type { RovingOrientation } from "@sohedra/primitives-core/foundation/composite";

import { getComputedStyle } from "../kernel/index.js";

function getOffset(ancestor: HTMLElement, element: HTMLElement, side: "left" | "top"): number {
	const propName = side === "left" ? "offsetLeft" : "offsetTop";
	let result = 0;
	let current = element;
	while (current.offsetParent) {
		result += current[propName];
		if (current.offsetParent === ancestor) {
			break;
		}
		current = current.offsetParent as HTMLElement;
	}
	return result;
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
	direction: "ltr" | "rtl",
	orientation: RovingOrientation,
): void {
	if (!scrollContainer || !element || !element.scrollTo) {
		return;
	}
	let targetX = scrollContainer.scrollLeft;
	let targetY = scrollContainer.scrollTop;
	const isOverflowingX = scrollContainer.clientWidth < scrollContainer.scrollWidth;
	const isOverflowingY = scrollContainer.clientHeight < scrollContainer.scrollHeight;

	if (isOverflowingX && orientation !== "vertical") {
		const offsetLeft = getOffset(scrollContainer, element, "left");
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
		if (direction === "ltr") {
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
		const offsetTop = getOffset(scrollContainer, element, "top");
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
