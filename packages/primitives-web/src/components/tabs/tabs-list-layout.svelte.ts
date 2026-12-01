import type { TabsListStore } from "@sohedra/primitives-core/tabs";
import type { Attachment } from "svelte/attachments";

import type { WebTypes } from "../../foundation/kernel/index.js";

/**
 * On Tabs.List: hands the list's element to its store, and reports a resize of the list or of any
 * tab it holds, which moves the indicator.
 */
export function attachTabsListLayout(list: TabsListStore<WebTypes>): Attachment<HTMLElement> {
	return (element) => {
		const release = list.attachElement(element);
		if (typeof ResizeObserver === "undefined") {
			return release;
		}
		const observer = new ResizeObserver(() => list.layoutChanged());
		observer.observe(element);
		// The observer follows the registered tabs.
		$effect(() => {
			const tabs = list.roving.collection.elements;
			for (const tab of tabs) {
				observer.observe(tab);
			}
			return () => {
				for (const tab of tabs) {
					observer.unobserve(tab);
				}
			};
		});
		return () => {
			observer.disconnect();
			release();
		};
	};
}
