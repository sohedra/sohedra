import type { LynxNode } from "@sohedra/lynx/elements";
import type { TabsListStore } from "@sohedra/primitives-core/tabs";
import { untrack } from "svelte";

import { layout, type LynxTypes } from "../../foundation/kernel/index.js";

/**
 * On Tabs.List: hands the list's element to its store, and reports a new box Lynx gives the list
 * or any tab it holds, which moves the indicator.
 */
export function attachTabsListLayout(
	list: TabsListStore<LynxTypes>,
): (element: LynxNode) => () => void {
	return (element) => {
		const release = list.attachElement(element);
		// Kept in step with the boxes of the list and its registered tabs.
		$effect(() => {
			void layout.get(element);
			for (const tab of list.roving.collection.elements) void layout.get(tab);
			untrack(() => list.layoutChanged());
		});
		return release;
	};
}
