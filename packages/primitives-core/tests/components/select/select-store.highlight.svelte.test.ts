// SelectSelectedIndex: which item of a select is selected, over the select's value: it follows the
// value while closed and moves while open only to an item that newly holds the value. The items
// register through a stand-in collection the test fills.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	type SelectRootChangeEventDetails,
	SelectSelectedIndex,
} from "../../../src/components/select/index.js";
import type { CollectionStore } from "../../../src/foundation/collection/index.js";
import { NULL_FIELD } from "../../../src/foundation/form/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import {
	type ListValueItemMetadata,
	ListValueStore,
	type ListValueStoreProps,
} from "../../../src/foundation/list/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

type Details = SelectRootChangeEventDetails<PlatformTypes>;
type Props = ListValueStoreProps<Details> & { value: unknown };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

const press = () => changeDetails(REASONS.itemPress);

/**
 * The selected index and the value it reads, as SelectStore builds them, over a select whose items
 * hold `itemValues`: the test changes `registry.values` as items register, and `select.open`.
 */
function setup(initial: Partial<MutableProps> = {}, itemValues: unknown[] = ["a", "b", "c"]) {
	const props = $state<MutableProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		name: undefined,
		multiple: undefined,
		itemToStringLabel: undefined,
		itemToStringValue: undefined,
		isItemEqualToValue: undefined,
		...initial,
	});
	const registry = $state({ values: itemValues });
	// Boundary: the value reads only the collection's size and entries, which the stand-in has.
	const collection = {
		get size() {
			return registry.values.length;
		},
		get entries() {
			return registry.values.map((value, index) => ({
				index,
				registration: { metadata: { value } },
			}));
		},
	} as unknown as CollectionStore<PlatformTypes, ListValueItemMetadata>;
	const select = $state({ open: false });
	const store = new ListValueStore<PlatformTypes, Details>(() => props, {
		name: "Select",
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		list: { disabled: false, collection },
		field: NULL_FIELD,
		scheduler: createFakePlatform().scheduler,
		noneDetails: (event) => createChangeEventDetails(REASONS.none, event),
	});
	const index = new SelectSelectedIndex({ popup: select, value: store });
	root(() => {
		store.connect();
		index.connect();
	});
	flushSync();
	return { props, registry, select, store, index };
}

describe("SelectSelectedIndex", () => {
	it("starts from defaultValue and follows the binding once it is set", () => {
		const { index, store, props } = setup({ defaultValue: "a" });
		expect(store.current).toBe("a");
		expect(props.value).toBe("a");
		props.value = "c";
		expect(store.current).toBe("c");
		expect(index.current).toBe(2);
	});

	it("follows the value while closed and holds the index while open", () => {
		const { index, props, select, store } = setup({ multiple: true, defaultValue: ["b"] });
		expect(index.current).toBe(1);

		select.open = true;
		flushSync();
		store.setValue(["b", "a"], press());
		flushSync();
		// Toggling items of an open multiple select doesn't move the anchor.
		expect(index.current).toBe(1);

		select.open = false;
		flushSync();
		expect(index.current).toBe(0);
		expect(props.value).toEqual(["b", "a"]);
	});

	it("re-anchors an open select when the items change", () => {
		const { index, registry, select } = setup({ defaultValue: "c" });
		select.open = true;
		flushSync();
		expect(index.current).toBe(2);
		registry.values = ["c", "a", "b"];
		flushSync();
		expect(index.current).toBe(0);
	});

	it("stays on what it located while open when the value's item was already there", () => {
		const { index, props, registry, select } = setup({ defaultValue: "c" });
		select.open = true;
		flushSync();
		props.value = "b";
		registry.values = ["a", "b"];
		flushSync();
		// "c" went, and no new item holds "b": the index locates "c" still.
		expect(index.current).toBe(null);

		select.open = false;
		flushSync();
		expect(index.current).toBe(1);
	});

	it("locates again with the comparer and mode the app changes while open", () => {
		const { index, props, select } = setup({ defaultValue: "B" }, ["a", "b"]);
		select.open = true;
		flushSync();
		expect(index.current).toBe(null);

		props.isItemEqualToValue = (item, value) =>
			String(item).toLowerCase() === String(value).toLowerCase();
		flushSync();

		expect(index.current).toBe(1);
	});

	it("is null while no item holds the value", () => {
		const { index, store } = setup({ defaultValue: "z" });
		expect(index.current).toBe(null);
		expect(store.valueAt(1)).toBe("b");
	});
});
