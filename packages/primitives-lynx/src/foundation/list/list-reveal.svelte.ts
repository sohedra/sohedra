import type { LynxElement } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { lynxPlatform, type Props } from "../kernel/index.js";
import { lynxListFocus } from "./list-navigation.js";
import type { ListRevealOptions } from "./list-types.js";

/** How long a placed list waits for its last layout before it is shown, in ms. */
const LONGEST_WAIT = 100;

/**
 * Opens a long list at its selected item, and draws it nowhere else first. The props are its
 * scroll-view's. Call it while the List part starts.
 */
export function useListReveal(options: () => ListRevealOptions): { readonly props: Props } {
	/** How often Lynx laid the list out: again once the popup is placed, which gives it its height. */
	let layouts = $state(0);
	/** Whether the selected item is in view. */
	let isShown = $state(untrack(() => !options().hasSelected));
	/** Whether the user scrolls or picks by now: the list stays where they left it. */
	let isTouched = false;

	// The scroll to the selected item, after each layout of the placed popup. Lynx tells of a layout a
	// frame before it can scroll by it.
	$effect(() => {
		if (layouts === 0 || !options().isPlaced) return;
		const { scheduler } = lynxPlatform;
		let cancel = scheduler.frame(() => {
			if (isTouched) return;
			const item: LynxElement | null = options().selectedElement();
			if (item) {
				lynxListFocus.scrollItem(item);
			}
			cancel = scheduler.frame(() => (isShown = true));
		});
		return () => cancel();
	});
	// A popup that grows into view is laid out all the while: its list is shown soon anyway.
	$effect(() => {
		if (!options().isPlaced) return;
		return lynxPlatform.scheduler.timeout(() => (isShown = true), LONGEST_WAIT);
	});

	return {
		get props() {
			return {
				// Lynx scrolls to an item only in a scroll-view that says which way it goes.
				"scroll-orientation": "vertical",
				// As high as its items, up to the room the popup leaves it.
				style: `flex-shrink: 1; min-height: 0; opacity: ${isShown ? 1 : 0}`,
				onlayoutchange: () => (layouts += 1),
				ontouchstart: () => (isTouched = true),
			};
		},
	};
}
