// ListNavigation: focus follows the highlight, and a newer item focus cancels the one the list
// queued before it, so a stale focus never lands on an item the highlight has left.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { ListNavigation, type ListPopupView } from "../../../src/foundation/list/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

function setup() {
	const items = [element("One"), element("Two")];
	const state = $state({ activeIndex: null as number | null });
	const popup: ListPopupView = {
		open: true,
		positionerElement: element("Positioner"),
		get activeIndex() {
			return state.activeIndex;
		},
		collection: {
			size: items.length,
			elements: items,
			elementAt: (index) => (index == null ? null : (items[index] ?? null)),
			facts: () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: undefined }),
		},
		navigate: (index) => {
			state.activeIndex = index;
		},
		setOpen: () => true,
	};
	const platform = createFakePlatform();
	const log: string[] = [];
	root(() => {
		const navigation = new ListNavigation(() => ({ selectedIndex: null }), {
			popup,
			scheduler: platform.scheduler,
		});
		navigation.connect();
		navigation.connectFocus({
			focusItem(item, sync) {
				const name = (item as unknown as { name: string }).name;
				log.push(`${sync ? "focus" : "queue"} ${name}`);
				return () => log.push(`cancel ${name}`);
			},
			scrollItem: () => {},
		});
	});
	flushSync();
	return { state, log };
}

describe("ListNavigation", () => {
	describe("focus", () => {
		it("cancels the item focus it queued before queuing focus on another item", () => {
			const { state, log } = setup();
			state.activeIndex = 0;
			flushSync();
			state.activeIndex = 1;
			flushSync();

			expect(log).toEqual(["queue One", "cancel One", "queue Two"]);
		});
	});
});
