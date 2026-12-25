import type { BoxRenderable, Renderable } from "@opentui/core";
import type { TabsIndicatorMeasurement } from "@sohedra/primitives-core/tabs";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

/** The cells a box's border takes on `side`, where an absolutely placed child starts inside. */
function borderOn(box: BoxRenderable, side: "left" | "top" | "right" | "bottom"): number {
	const { border } = box;
	return border === true || (Array.isArray(border) && border.includes(side)) ? 1 : 0;
}

/** Measures the active tab relative to the inside of its list's border, in cells. */
export function measureActiveTab(
	tab: OpenTUIElement,
	list: OpenTUIElement,
): TabsIndicatorMeasurement | null {
	// Boundary: the tab and the list are boxes, whose renderables have a place once laid out.
	const tabBox = tab.renderable as Renderable | null;
	const listBox = list.renderable as BoxRenderable | null;
	if (!tabBox || !listBox) return null;
	return {
		left: tabBox.x - listBox.x - borderOn(listBox, "left"),
		top: tabBox.y - listBox.y - borderOn(listBox, "top"),
		width: tabBox.width,
		height: tabBox.height,
		scrollWidth: listBox.width - borderOn(listBox, "left") - borderOn(listBox, "right"),
		scrollHeight: listBox.height - borderOn(listBox, "top") - borderOn(listBox, "bottom"),
	};
}
