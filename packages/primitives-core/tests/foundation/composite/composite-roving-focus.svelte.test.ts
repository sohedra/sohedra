// RovingFocus: the one tab stop of a group's items, seeded from the active item or off a disabled
// one, kept on its element as items come and go, moved by the arrow keys and by the pointer when
// items highlight on hover, none for a disabled group, and the first item to ask taking it early.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import type { ItemFacts } from "../../../src/foundation/collection/index.js";
import { RovingFocus, type RovingFocusProps } from "../../../src/foundation/composite/index.js";
import type { KeyFacts } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

interface Item {
	readonly name: string;
	facts: Partial<ItemFacts>;
	active?: boolean;
}

function key(value: string, modifiers: Partial<KeyFacts> = {}): KeyFacts {
	return {
		key: value,
		shiftKey: false,
		ctrlKey: false,
		altKey: false,
		metaKey: false,
		composing: false,
		...modifiers,
	};
}

/**
 * A roving tab stop whose items' document order is the order of the `document` array; `add` and
 * `remove` register and unregister them, `sync` reports that the items changed.
 */
function setup(initial: Partial<RovingFocusProps> = {}) {
	const document: Item[] = [];
	const platform = createFakePlatform({
		order: {
			compare: (a, b) => document.indexOf(a as Item) - document.indexOf(b as Item),
		},
	});
	const props = $state<{
		-readonly [K in keyof RovingFocusProps]: RovingFocusProps[K];
	}>({
		rtl: false,
		disabled: false,
		...initial,
	});
	const store = new RovingFocus<FakeTypes>(() => props, {
		order: platform.order,
		modifierKeys: ["Shift"],
	});
	const unregister = new Map<Item, () => void>();

	const facts = (item: Item): ItemFacts => ({
		label: item.name,
		hidden: false,
		disabled: false,
		nativelyDisabled: false,
		active: item.active ?? false,
		...item.facts,
	});

	return {
		store,
		props,
		/** Inserts items at `at` in document order and registers them. */
		add(names: string[], options: { at?: number; facts?: Partial<ItemFacts>[] } = {}) {
			const added = names.map((name, i) => ({
				name,
				facts: options.facts?.[i] ?? {},
			}));
			document.splice(options.at ?? document.length, 0, ...added);
			for (const item of added) {
				unregister.set(
					item,
					store.collection.register(
						item as unknown as Element,
						{ metadata: null, facts: () => facts(item) },
						store.collection.createOwner(),
					),
				);
			}
			flushSync();
			return added;
		},
		remove(name: string) {
			const item = document.find((entry) => entry.name === name)!;
			unregister.get(item)?.();
			document.splice(document.indexOf(item), 1);
			flushSync();
		},
		item(name: string) {
			return document.find((entry) => entry.name === name)!;
		},
		/** The items changed: each item's active flag is read with its facts. */
		sync() {
			return store.syncItems();
		},
	};
}

describe("RovingFocus", () => {
	it("starts at index 0 and gives the highlighted item the only tab stop", () => {
		const { store, add } = setup();
		add(["a", "b", "c"]);
		expect(store.highlightedIndex).toBe(0);
		expect([0, 1, 2].map((index) => store.tabIndex(index))).toEqual([0, -1, -1]);
	});

	it("gives no item a tab stop while the group is disabled", () => {
		const { store, props, add } = setup();
		add(["a", "b"]);
		props.disabled = true;
		expect([0, 1].map((index) => store.tabIndex(index))).toEqual([-1, -1]);
	});

	it("lets only the first item that asks take the tab stop before the items register", () => {
		const { store } = setup();
		expect(store.guessTabStop()).toBe(true);
		expect(store.guessTabStop()).toBe(false);
	});

	describe("seeding", () => {
		it("does nothing for an empty list", () => {
			const { store, sync } = setup();
			expect(sync()).toBe(-1);
			expect(store.highlightedIndex).toBe(0);
		});

		it("seeds the highlight from the active item, and says to bring it into view", () => {
			const { store, add, item, sync } = setup();
			add(["a", "b", "c"]);
			item("c").active = true;
			expect(sync()).toBe(2);
			expect(store.highlightedIndex).toBe(2);
		});

		it("seeds off a disabled first item, and keeps index 0 when every item is disabled", () => {
			const first = setup();
			first.add(["a", "b", "c"], { facts: [{ disabled: true }] });
			expect(first.sync()).toBe(-1);
			expect(first.store.highlightedIndex).toBe(1);

			const all = setup();
			all.add(["a", "b"], { facts: [{ disabled: true }, { disabled: true }] });
			all.sync();
			expect(all.store.highlightedIndex).toBe(0);
		});

		it("seeds off a disabled active item onto the first item that can hold the tab stop", () => {
			const { store, add, sync } = setup();
			add(["a", "b", "c"], {
				facts: [{ disabled: true }, { disabled: true, active: true }, {}],
			});
			sync();
			expect(store.highlightedIndex).toBe(2);
		});

		it("seeds from a disabled active item when every item is disabled", () => {
			const { store, add, sync } = setup();
			add(["a", "b"], {
				facts: [{ disabled: true }, { disabled: true, active: true }],
			});
			sync();
			expect(store.highlightedIndex).toBe(1);
		});

		it("counts only the items hidden themselves while the group's root is hidden", () => {
			const { store, add } = setup();
			let rootHidden = true;
			store.attachRoot(() => rootHidden);
			root(() => store.connect());
			add(["a", "b", "c"], {
				facts: [
					{ hidden: true, disabled: true, active: true },
					{ hidden: true, hiddenItself: true },
					{ hidden: true },
				],
			});
			expect(store.highlightedIndex).toBe(2);

			rootHidden = false;
			store.syncTabStop();
			expect(store.highlightedIndex).toBe(0);
		});

		it("counts the root as shown once it detaches", () => {
			const { store, add, sync } = setup();
			const detach = store.attachRoot(() => true);
			add(["a", "b"], {
				facts: [{ hidden: true, disabled: true, active: true }, { hidden: true }],
			});
			detach();
			sync();
			expect(store.highlightedIndex).toBe(0);
		});

		it("moves a tab stop left on a skipped item once disabledIndices resolve after seeding", () => {
			const { store, props, add } = setup();
			root(() => store.connect());
			add(["a", "b"]);
			expect(store.highlightedIndex).toBe(0);

			props.disabledIndices = [0];
			flushSync();
			expect(store.highlightedIndex).toBe(1);
		});

		it("seeds once its items connect, and brings the active item into view once", () => {
			const { store, add } = setup();
			const reveal = vi.fn();
			store.events.on("reveal", reveal);
			root(() => store.connect());
			add(["a", "b"], { facts: [{}, { active: true }] });
			expect(reveal).toHaveBeenCalledExactlyOnceWith(1);
			expect(store.highlightedIndex).toBe(1);

			add(["c"]);
			expect(reveal).toHaveBeenCalledTimes(1);
		});
	});

	describe("syncing the tab stop after seeding", () => {
		it("moves to the active item, and past it while it is disabled", () => {
			const { store, add, item, sync } = setup();
			add(["a", "b", "c"]);
			sync();
			item("c").active = true;
			expect(store.syncTabStop()).toBe(2);
			expect(store.highlightedIndex).toBe(2);

			item("c").facts = { disabled: true };
			store.syncTabStop();
			expect(store.highlightedIndex).toBe(0);
		});

		it("leaves the tab stop to the items' change while the highlighted item has just left", () => {
			const { store, add, remove, item, sync } = setup();
			add(["a", "b"]);
			sync();
			store.highlight(1);
			item("a").active = true;
			remove("b");
			expect(store.syncTabStop()).toBe(-1);
			expect(store.highlightedIndex).toBe(1);
		});
	});

	describe("as items come and go", () => {
		it("keeps the tab stop on its element when an earlier item is removed", () => {
			const { store, add, remove, sync } = setup();
			add(["a", "b", "c", "d"]);
			sync();
			store.highlight(2);
			remove("a");
			sync();
			expect(store.highlightedIndex).toBe(1);
		});

		it("moves the tab stop back into range when the highlighted item is removed", () => {
			const { store, add, remove, sync } = setup();
			add(["a", "b", "c"]);
			sync();
			store.highlight(2);
			remove("c");
			sync();
			expect(store.highlightedIndex).toBe(0);
		});

		it("moves the tab stop to the active item, skipping items that can't hold it", () => {
			const { store, add, remove, item, sync } = setup();
			add(["a", "b", "c", "d"], {
				facts: [{ hidden: true }, { disabled: true }],
			});
			item("c").active = true;
			sync();
			expect(store.highlightedIndex).toBe(2);
			store.highlight(3);
			remove("d");
			sync();
			expect(store.highlightedIndex).toBe(2);
		});

		it("keeps a replacement at the same index, and index 0 when no item can hold the tab stop", () => {
			const { store, add, remove, sync } = setup();
			add(["a", "b", "c"], { facts: [{ disabled: true }, { disabled: true }] });
			sync();
			expect(store.highlightedIndex).toBe(2);
			remove("c");
			sync();
			expect(store.highlightedIndex).toBe(0);

			const replaced = setup();
			replaced.add(["a", "b"]);
			replaced.sync();
			replaced.store.highlight(1);
			replaced.remove("b");
			replaced.add(["b2"]);
			replaced.sync();
			expect(replaced.store.highlightedIndex).toBe(1);
		});

		it("follows the items once connected, keeping the tab stop on its element", () => {
			const { store, add } = setup();
			root(() => store.connect());
			add(["b", "c"]);
			store.highlight(1);
			add(["a"], { at: 0 });
			expect(store.highlightedIndex).toBe(2);
		});
	});

	describe("keyDown", () => {
		it("moves the highlight with the arrows, wrapping at the ends, and returns the new index", () => {
			const { store, add } = setup();
			add(["a", "b", "c"]);
			expect(store.keyDown(key("ArrowDown"), { textInput: null })).toBe(1);
			expect(store.highlightedIndex).toBe(1);
			store.highlight(2);
			expect(store.keyDown(key("ArrowRight"), { textInput: null })).toBe(0);
			expect(store.keyDown(key("ArrowUp"), { textInput: null })).toBe(2);
		});

		it("swaps Left and Right in right-to-left text", () => {
			const { store, add } = setup({ rtl: true });
			add(["a", "b"]);
			expect(store.rtl).toBe(true);
			expect(store.keyDown(key("ArrowLeft"), { textInput: null })).toBe(1);
		});

		it("moves with the modifiers it allows held, and nothing with others or other keys", () => {
			const { store, add } = setup();
			add(["a", "b"]);
			expect(
				store.keyDown(key("ArrowDown", { shiftKey: true }), {
					textInput: null,
				}),
			).toBe(1);
			expect(store.keyDown(key("ArrowDown", { ctrlKey: true }), { textInput: null })).toBe(null);
			expect(store.keyDown(key("Tab"), { textInput: null })).toBe(null);
			expect(store.highlightedIndex).toBe(1);
		});
	});

	it("focuses an item the pointer moves over only when items highlight on hover", () => {
		const { store, props, add } = setup();
		add(["a", "b"]);
		expect(store.highlightsOnHover(1, false)).toBe(false);
		props.highlightItemOnHover = true;
		expect(store.highlightsOnHover(1, false)).toBe(true);
		expect(store.highlightsOnHover(1, true)).toBe(false);
		expect(store.highlightsOnHover(0, false)).toBe(false);
	});
});
