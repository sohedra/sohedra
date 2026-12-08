// CollectionStore: items indexed by document order whatever order they register in, an element
// several owners register, re-sorting, the identity of its entries, what it answers per index, and
// the order observer it keeps while items move without registering.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	CollectionStore,
	type CollectionRegistration,
} from "../../../src/foundation/collection/index.js";
import type { OrderObserver, PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { itemFacts } from "../../kit/kit-list.js";

/** An element the fake platform orders by its `order`. */
type Ordered = { order: number };

const facts = () => itemFacts({ label: "x" });

/** A registration with `metadata`. */
function registration<Metadata>(metadata: Metadata): CollectionRegistration<Metadata> {
	return { metadata, facts };
}

/** A collection whose elements are in document order by their `order`. */
function setup(observe?: OrderObserver) {
	const platform = createFakePlatform({
		order: { compare: (a, b) => (a as Ordered).order - (b as Ordered).order, observe },
	});
	return new CollectionStore<PlatformTypes, string | null>({ order: platform.order });
}

describe("CollectionStore", () => {
	it("indexes items by document order, whatever the registration order", () => {
		const store = setup();
		const a = { order: 2 };
		const b = { order: 1 };
		const c = { order: 3 };
		store.register(a, registration(null), store.createOwner());
		store.register(c, registration(null), store.createOwner());
		store.register(b, registration(null), store.createOwner());
		expect(store.elements).toEqual([b, a, c]);
		expect(store.indexOf(a)).toBe(1);
		expect(store.indexOf({ order: 9 })).toBe(-1);
	});

	it("replaces an owner's registration, and its stale unregistration leaves the new one alone", () => {
		const store = setup();
		const a = { order: 1 };
		const owner = store.createOwner();
		const unregisterOld = store.register(a, registration("old"), owner);
		store.register(a, registration("new"), owner);
		expect(store.metadata(0)).toBe("new");
		unregisterOld();
		expect(store.metadata(0)).toBe("new");
	});

	describe("an element several owners register (nested items on one element)", () => {
		it("is kept by the owner created first, whatever the registration order", () => {
			const store = setup();
			const shared = { order: 1 };
			const outer = store.createOwner();
			const inner = store.createOwner();
			store.register(shared, registration("inner"), inner);
			store.register(shared, registration("outer"), outer);
			expect(store.metadata(0)).toBe("outer");
			expect(store.elements).toEqual([shared]);
		});

		it("keeps the first owner's registration when only a later owner re-registers", () => {
			const store = setup();
			const shared = { order: 1 };
			const outer = store.createOwner();
			const inner = store.createOwner();
			store.register(shared, registration("outer"), outer);
			const unregisterInner = store.register(shared, registration("inner"), inner);
			const items = store.entries;
			// The inner item's metadata changes: its effect unregisters and registers again.
			unregisterInner();
			store.register(shared, registration("inner 2"), inner);
			expect(store.metadata(0)).toBe("outer");
			expect(store.entries).toBe(items);
		});

		it("passes to the next owner when the first unregisters, and back when it returns", () => {
			const store = setup();
			const shared = { order: 1 };
			const outer = store.createOwner();
			const inner = store.createOwner();
			const unregisterOuter = store.register(shared, registration("outer"), outer);
			store.register(shared, registration("inner"), inner);
			unregisterOuter();
			expect(store.metadata(0)).toBe("inner");
			store.register(shared, registration("outer again"), outer);
			expect(store.metadata(0)).toBe("outer again");
		});

		it("forgets the element once every owner unregisters", () => {
			const store = setup();
			const shared = { order: 1 };
			const unregisterOuter = store.register(shared, registration("outer"), store.createOwner());
			const unregisterInner = store.register(shared, registration("inner"), store.createOwner());
			unregisterInner();
			unregisterOuter();
			expect(store.size).toBe(0);
			expect(store.indexOf(shared)).toBe(-1);
		});
	});

	it("re-sorts on invalidate", () => {
		const store = setup();
		const a = { order: 1 };
		const b = { order: 2 };
		store.register(a, registration(null), store.createOwner());
		store.register(b, registration(null), store.createOwner());
		a.order = 3;
		store.invalidate();
		expect(store.elements).toEqual([b, a]);
	});

	it("keeps the items' identity until an index, element or registration changes", () => {
		const store = setup();
		const a = { order: 1 };
		const b = { order: 2 };
		store.register(a, registration(null), store.createOwner());
		const owner = store.createOwner();
		store.register(b, registration(null), owner);
		const items = store.entries;
		// An invalidation that leaves the order as it was publishes nothing new.
		store.invalidate();
		expect(store.entries).toBe(items);
		store.register(b, registration("changed"), owner);
		expect(store.entries).not.toBe(items);
		expect(store.metadata(1)).toBe("changed");
	});

	it("answers per index: the element, the facts, the label and the metadata", () => {
		const store = setup();
		const a = { order: 1 };
		store.register(a, registration("meta"), store.createOwner());
		expect(store.size).toBe(1);
		expect(store.elementAt(0)).toBe(a);
		expect(store.elementAt(-1)).toBe(null);
		expect(store.elementAt(null)).toBe(null);
		expect(store.elementAt(1)).toBe(null);
		expect(store.facts(0)).toEqual(itemFacts({ label: "x" }));
		expect(store.label(0)).toBe("x");
		expect(store.label(1)).toBeUndefined();
		expect(store.metadata(1)).toBe(null);
		expect(store.indexOf(null)).toBe(-1);
	});

	it("guesses indexes and numbers owners in the order they are asked for", () => {
		const store = setup();
		expect([store.guessIndex(), store.guessIndex()]).toEqual([0, 1]);
		expect([store.createOwner(), store.createOwner()]).toEqual([0, 1]);
	});

	describe("connect", () => {
		function connected() {
			const stop = vi.fn();
			const observe = vi.fn((_elements: readonly object[], _moved: () => void) => stop);
			const store = setup(observe);
			root(() => store.connect());
			flushSync();
			return { store, observe, stop };
		}

		it("observes nothing while the collection has fewer than two items", () => {
			const { store, observe } = connected();
			store.register({ order: 1 }, registration(null), store.createOwner());
			flushSync();
			expect(observe).not.toHaveBeenCalled();
		});

		it("observes the registered elements, and stops when they change", () => {
			const { store, observe, stop } = connected();
			const a = { order: 1 };
			const b = { order: 2 };
			store.register(a, registration(null), store.createOwner());
			store.register(b, registration(null), store.createOwner());
			flushSync();
			expect(observe).toHaveBeenCalledTimes(1);
			expect(observe.mock.calls[0]?.[0]).toEqual([a, b]);
			store.register({ order: 3 }, registration(null), store.createOwner());
			flushSync();
			expect(stop).toHaveBeenCalledTimes(1);
			expect(observe).toHaveBeenCalledTimes(2);
		});

		it("re-sorts when the observer reports a move, and observes again", () => {
			const { store, observe } = connected();
			const a = { order: 1 };
			const b = { order: 2 };
			store.register(a, registration(null), store.createOwner());
			store.register(b, registration(null), store.createOwner());
			flushSync();
			a.order = 3;
			observe.mock.calls[0]?.[1]();
			flushSync();
			expect(store.elements).toEqual([b, a]);
			expect(observe).toHaveBeenCalledTimes(2);
		});

		it("re-sorts on a move reported after an item registered again in place", () => {
			const { store, observe } = connected();
			const a = { order: 1 };
			const b = { order: 2 };
			const owner = store.createOwner();
			store.register(a, registration("before"), owner);
			store.register(b, registration(null), store.createOwner());
			flushSync();
			store.register(a, registration("after"), owner);
			flushSync();
			expect(store.metadata(0)).toBe("after");

			a.order = 3;
			observe.mock.lastCall?.[1]();
			flushSync();
			expect(store.elements).toEqual([b, a]);
		});
	});
});
