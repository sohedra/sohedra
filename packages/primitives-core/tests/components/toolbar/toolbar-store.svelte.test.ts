// ToolbarStore: its defaults, the items navigation skips (disabled and not focusable when disabled,
// from their metadata), and the tab stop leaving such an item, first or later.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	TOOLBAR_LINK_METADATA,
	type ToolbarRootItemMetadata,
	ToolbarStore,
	type ToolbarStoreProps,
} from "../../../src/components/toolbar/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

type MutableProps = { -readonly [K in keyof ToolbarStoreProps]: ToolbarStoreProps[K] };
/** An item element: its place in document order. */
type Element = { order: number };

/** The store as Toolbar.Root builds it, with `add` registering items as its parts do. */
function setupToolbar(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		disabled: undefined,
		orientation: undefined,
		loopFocus: undefined,
		direction: "ltr",
		...initial,
	});
	const platform = createFakePlatform({
		order: { compare: (a, b) => (a as Element).order - (b as Element).order },
	});
	const store = new ToolbarStore<FakeTypes>(() => props, { order: platform.order });
	root(() => store.roving.connectItems({}));
	flushSync();
	const facts = () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "" });
	return {
		store,
		props,
		/** Registers items with the given metadata, in document order. */
		add(...metadata: ToolbarRootItemMetadata[]) {
			const registered = metadata.map((entry, order) =>
				store.roving.collection.register(
					{ order },
					{ metadata: entry, facts },
					store.roving.collection.createOwner(),
				),
			);
			flushSync();
			return registered;
		},
	};
}

const ENABLED = { disabled: false, focusableWhenDisabled: true };
const FOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: true };
const UNFOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: false };

describe("ToolbarStore", () => {
	it("applies the defaults", () => {
		const { store } = setupToolbar();
		expect(store.state).toEqual({ disabled: false, orientation: "horizontal" });
		expect(store.roving.orientation).toBe("horizontal");
	});

	it("skips only items disabled and not focusable when disabled", () => {
		const { store, add } = setupToolbar();
		add(ENABLED, FOCUSABLE_DISABLED, UNFOCUSABLE_DISABLED, TOOLBAR_LINK_METADATA);
		expect(store.disabledIndices).toEqual([2]);
	});

	it("moves the initial tab stop off a disabled, non-focusable first item", () => {
		const { store, add } = setupToolbar();
		add(UNFOCUSABLE_DISABLED, ENABLED);
		expect(store.roving.highlightedIndex).toBe(1);
	});

	it("moves the tab stop off an item that becomes disabled and not focusable later", () => {
		const { store } = setupToolbar();
		const platformItem = { order: 0 };
		const owner = store.roving.collection.createOwner();
		const facts = () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "" });
		store.roving.collection.register(platformItem, { metadata: ENABLED, facts }, owner);
		store.roving.collection.register(
			{ order: 1 },
			{ metadata: ENABLED, facts },
			store.roving.collection.createOwner(),
		);
		flushSync();
		expect(store.roving.highlightedIndex).toBe(0);
		store.roving.collection.register(
			platformItem,
			{ metadata: UNFOCUSABLE_DISABLED, facts },
			owner,
		);
		flushSync();
		expect(store.disabledIndices).toEqual([0]);
		expect(store.roving.highlightedIndex).toBe(1);
	});
});
