import type { TabsIndicatorMeasurement } from "@sohedra/primitives-core/tabs";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { PageRect } from "../../foundation/kernel/index.js";

/** An element with the box Lynx last reported for it, of which only the size is sure to hold. */
interface Reported {
	readonly element: LynxElement;
	readonly size: PageRect;
}

const NOT_SCROLLED = { scrollX: 0, scrollY: 0 };

/**
 * Measures the active tab relative to its list, both at once: Lynx reports the new box of what is laid
 * out again itself, and so of neither after a scroll, and of the list alone once that has moved.
 */
export async function measureActiveTab(
	tab: Reported,
	list: Reported,
): Promise<TabsIndicatorMeasurement> {
	const [tabRect, listRect, { scrollX, scrollY }] = await Promise.all([
		tab.element.invoke("boundingClientRect"),
		list.element.invoke("boundingClientRect"),
		list.element.tag === "scroll-view" ? list.element.invoke("getScrollInfo") : NOT_SCROLLED,
	]);
	// A popup around the list may still grow.
	const scaleX = listRect.width / list.size.width || 1;
	const scaleY = listRect.height / list.size.height || 1;
	return {
		left: (tabRect.left - listRect.left) / scaleX + scrollX,
		top: (tabRect.top - listRect.top) / scaleY + scrollY,
		width: tab.size.width,
		height: tab.size.height,
		scrollWidth: list.size.width,
		scrollHeight: list.size.height,
	};
}
