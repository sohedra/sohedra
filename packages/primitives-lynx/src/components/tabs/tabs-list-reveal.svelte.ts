import type { TabsListStore } from "@sohedra/primitives-core/tabs";

import {
	layout,
	lynxPlatform,
	type LynxTypes,
	type PageRect,
} from "../../foundation/kernel/index.js";

const isInside = (box: PageRect, around: PageRect): boolean =>
	box.x >= around.x &&
	box.x + box.width <= around.x + around.width &&
	box.y >= around.y &&
	box.y + box.height <= around.y + around.height;

/**
 * A list that the app draws as a scroll-view starts at its active tab, if Lynx laid that out beyond its
 * edge. Call it while the list starts.
 */
export function revealActiveTab(list: TabsListStore<LynxTypes>): void {
	let isDone = false;
	$effect(() => {
		const { element, root } = list;
		const view = element?.tag === "scroll-view" ? layout.get(element) : undefined;
		if (isDone || !view) return;
		const tab = root.value == null ? null : root.tabElement(root.value);
		const box = tab && layout.get(tab);
		// It isn't laid out yet.
		if (tab && !box) return;
		isDone = true;
		if (!tab || !box || isInside(box, view)) return;
		const options = { block: "center", inline: "center", behavior: "none" } as const;
		// Lynx tells of a layout a frame before it can scroll by it.
		lynxPlatform.scheduler.frame(() => {
			tab.invoke("scrollIntoView", { scrollIntoViewOptions: options }).catch(() => {});
		});
	});
}
