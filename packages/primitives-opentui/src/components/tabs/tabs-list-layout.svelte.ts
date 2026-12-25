import type { Renderable } from "@opentui/core";
import type { TabsListStore } from "@sohedra/primitives-core/tabs";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The renderable of an attached box. */
function renderableOf(element: OpenTUIElement): Renderable {
	// Boundary: the list and its tabs are boxes, attached by the time an attachment runs.
	return element.renderable as Renderable;
}

/**
 * On Tabs.List: hands the list's element to its store, and reports a resize of the list or
 * of any tab it holds, which moves the indicator.
 */
export function attachTabsListLayout(
	list: TabsListStore<OpenTUITypes>,
): (element: OpenTUIElement) => () => void {
	return (element) => {
		const release = list.attachElement(element);
		const changed = () => list.layoutChanged();
		const listBox = renderableOf(element);
		listBox.on("resize", changed);
		// The listener follows the registered tabs.
		$effect(() => {
			const tabs = list.roving.collection.elements.map(renderableOf);
			for (const tab of tabs) tab.on("resize", changed);
			return () => {
				for (const tab of tabs) tab.off("resize", changed);
			};
		});
		return () => {
			listBox.off("resize", changed);
			release();
		};
	};
}
