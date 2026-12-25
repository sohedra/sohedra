import type { TabsIndicatorMeasurement } from "@sohedra/primitives-core/tabs";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { layout } from "../../foundation/kernel/index.js";

/** Measures the active tab relative to its list, from the boxes Lynx last reported. */
export function measureActiveTab(
	tab: LynxElement,
	list: LynxElement,
): TabsIndicatorMeasurement | null {
	const tabBox = layout.get(tab);
	const listBox = layout.get(list);
	if (!tabBox || !listBox) return null;
	return {
		left: tabBox.x - listBox.x,
		top: tabBox.y - listBox.y,
		width: tabBox.width,
		height: tabBox.height,
		scrollWidth: listBox.width,
		scrollHeight: listBox.height,
	};
}
