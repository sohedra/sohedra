// CollectionItem: an item's index, guessed from render order until its element registers, its
// element while registered, and an unregistration that forgets only its own element.
import { describe, expect, it } from "vitest";

import { CollectionItem, CollectionStore } from "../../../src/foundation/collection/index.js";
import type { PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { itemFacts } from "../../kit/kit-list.js";
import { element } from "../../kit/kit-stand-ins.js";

const facts = () => itemFacts({ label: "x" });

/** A collection whose elements are in document order by `order`, and items built on it. */
function setup() {
	const order: object[] = [];
	const platform = createFakePlatform({
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
	});
	const collection = new CollectionStore<PlatformTypes, string>({ order: platform.order });
	const metadata = $state({ value: "first" });
	const item = () => new CollectionItem(() => ({ metadata: metadata.value }), { collection });
	return { collection, order, metadata, item };
}

describe("CollectionItem", () => {
	it("guesses its index from render order until its element registers", () => {
		const { item } = setup();
		const first = item();
		const second = item();
		expect(first.index).toBe(0);
		expect(second.index).toBe(1);
		expect(second.element).toBe(null);
	});

	it("takes its place in document order once registered", () => {
		const { item, order } = setup();
		const first = item();
		const second = item();
		const a = element("a");
		const b = element("b");
		// The second item renders first in the document.
		order.push(b, a);
		first.register(a, facts);
		second.register(b, facts);
		expect(first.index).toBe(1);
		expect(second.index).toBe(0);
		expect(first.element).toBe(a);
	});

	it("registers its metadata, and new metadata when it registers again", () => {
		const { collection, item, order, metadata } = setup();
		const first = item();
		const a = element("a");
		order.push(a);
		first.register(a, facts);
		expect(collection.metadata(0)).toBe("first");
		metadata.value = "second";
		first.register(a, facts);
		expect(collection.metadata(0)).toBe("second");
	});

	it("forgets its element on unregistration, unless it registered another since", () => {
		const { collection, item, order } = setup();
		const first = item();
		const a = element("a");
		const b = element("b");
		order.push(a, b);
		const unregisterA = first.register(a, facts);
		first.register(b, facts);
		unregisterA();
		expect(first.element).toBe(b);
		const unregisterB = first.register(b, facts);
		unregisterB();
		expect(first.element).toBe(null);
		expect(collection.indexOf(b)).toBe(-1);
	});

	it("shares an element another item registers, at one index", () => {
		const { collection, item, order } = setup();
		const outer = item();
		const inner = item();
		const shared = element("shared");
		order.push(shared);
		inner.register(shared, facts);
		outer.register(shared, facts);
		expect(collection.size).toBe(1);
		expect(outer.index).toBe(0);
		expect(inner.index).toBe(0);
	});
});
