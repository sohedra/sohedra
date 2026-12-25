// Measuring the active tab for Tabs.Indicator: its offset in the list (transform-immune, refined
// to sub-pixels where its rectangle agrees), its size, and the list's scrollable extent.
import type { TabsIndicatorMeasurement } from "@sohedra/primitives-core/tabs";

import { getLayoutOffset } from "../../foundation/composite/index.js";
import { getElementTransform } from "../../foundation/gesture/index.js";
import { ownerWindow } from "../../foundation/kernel/index.js";
import { getCssDimensions } from "../../foundation/position/index.js";

// `offsetLeft`/`offsetTop` are rounded to whole pixels and the error can compound across the
// offset parent chain.
const MAX_LAYOUT_ROUNDING_ERROR = 2;

// A `translate` longhand component in pixels: percentages of the border box, anything else that
// isn't a plain number (`calc(…)`) as no translation.
function resolveTranslateLength(value: string | undefined, referenceSize: number): number {
	if (!value) {
		return 0;
	}
	const numeric = Number.parseFloat(value);
	if (!Number.isFinite(numeric)) {
		return 0;
	}
	return value.endsWith("%") ? (numeric / 100) * referenceSize : numeric;
}

/** The tab's own 2D translation: its `transform` matrix's plus its `translate` longhand. */
function getActiveTabTranslation(element: HTMLElement) {
	const { x, y } = getElementTransform(element);
	let translateX = x;
	let translateY = y;
	const { translate } = ownerWindow(element).getComputedStyle(element);
	if (translate && translate !== "none") {
		const parts = translate.split(" ");
		translateX += resolveTranslateLength(parts[0], element.offsetWidth);
		translateY += resolveTranslateLength(parts[1], element.offsetHeight);
	}
	return { x: translateX, y: translateY };
}

/**
 * Measures the active tab relative to its list. The layout offset is transform-immune; the
 * rectangle-based one is sub-pixel precise and wins when the two agree (no rotation, skew, flip
 * or 3D transform warps it), with the tab's own translation taken out so the indicator follows a
 * tab-local animation.
 */
export function measureActiveTab(tab: HTMLElement, list: HTMLElement): TabsIndicatorMeasurement {
	const { width, height } = getCssDimensions(tab);
	const { width: listWidth, height: listHeight } = getCssDimensions(list);
	const tabRect = tab.getBoundingClientRect();
	const listRect = list.getBoundingClientRect();
	const scaleX = listWidth > 0 ? listRect.width / listWidth : 1;
	const scaleY = listHeight > 0 ? listRect.height / listHeight : 1;

	let { left, top } = getLayoutOffset(tab, list);
	const rectLeft = (tabRect.left - listRect.left) / scaleX + list.scrollLeft - list.clientLeft;
	const rectTop = (tabRect.top - listRect.top) / scaleY + list.scrollTop - list.clientTop;
	const translation = getActiveTabTranslation(tab);
	if (
		Math.abs(rectLeft - translation.x - left) <= MAX_LAYOUT_ROUNDING_ERROR &&
		Math.abs(rectTop - translation.y - top) <= MAX_LAYOUT_ROUNDING_ERROR
	) {
		left = rectLeft;
		top = rectTop;
	}

	return {
		left,
		top,
		width,
		height,
		scrollWidth: list.scrollWidth,
		scrollHeight: list.scrollHeight,
	};
}
