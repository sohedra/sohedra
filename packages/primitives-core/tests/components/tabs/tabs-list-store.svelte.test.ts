// TabsListStore: activation on focus, which selected tab takes the tab stop, the root's state, and
// the element and layout version the indicator measures against.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	TabsIndicatorStore,
	TabsListStore,
	TabsStore,
	TabsTabStore,
} from "../../../src/components/tabs/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

function setup(listProps: { activateOnFocus?: boolean } = {}) {
	const platform = createFakePlatform({ order: { compare: () => 0 } });
	const rootProps = $state({
		value: 0 as unknown,
		defaultValue: undefined,
		onValueChange: undefined,
		orientation: undefined,
	});
	const tabProps = $state({
		value: 1 as unknown,
		disabled: false as boolean | undefined,
		id: "t1",
	});
	let root!: TabsStore<FakeTypes>;
	let list!: TabsListStore<FakeTypes>;
	let tab!: TabsTabStore<FakeTypes>;
	let indicator!: TabsIndicatorStore<FakeTypes>;
	effectRoot(() => {
		root = new TabsStore<FakeTypes>(() => rootProps, {
			value: bound(
				() => rootProps.value,
				(next) => (rootProps.value = next),
			),
			placement: () => ({ left: 0, top: 0 }),
			changeEvent: () => ({}) as never,
			order: platform.order,
		});
		root.connect();
		list = new TabsListStore<FakeTypes>(
			() => ({
				activateOnFocus: listProps.activateOnFocus,
				loopFocus: undefined,
				direction: "ltr",
			}),
			{ root, order: platform.order },
		);
		list.connect();
		tab = new TabsTabStore<FakeTypes>(() => tabProps, {
			list,
			highlightSource: () => ({ focusWithinList: false }),
		});
		indicator = new TabsIndicatorStore<FakeTypes>({ list });
	});
	flushSync();
	return { root, list, tab, indicator, rootProps, tabProps };
}

describe("TabsListStore", () => {
	it("activates a focused tab only with activateOnFocus", () => {
		expect(setup().list.activateOnFocus).toBe(false);
		expect(setup({ activateOnFocus: true }).list.activateOnFocus).toBe(true);
	});

	it("gives the tab stop to an enabled selected tab without it, while focus is outside the list", () => {
		const { list } = setup();
		const outside = { focusWithinList: false };
		list.roving.highlight(0);
		expect(list.takesHighlight(1, false, outside)).toBe(true);
		expect(list.takesHighlight(0, false, outside)).toBe(false);
		expect(list.takesHighlight(-1, false, outside)).toBe(false);
		expect(list.takesHighlight(1, true, outside)).toBe(false);
		expect(list.takesHighlight(1, false, { focusWithinList: true })).toBe(false);
	});

	it("shows the root's state", () => {
		const { list, root } = setup();
		expect(list.state).toBe(root.state);
		expect(list.state.orientation).toBe("horizontal");
	});

	it("keeps its element until that element is released, and counts layout changes", () => {
		const { list } = setup();
		const first = { name: "first" } as never;
		const second = { name: "second" } as never;
		const releaseFirst = list.attachElement(first);
		list.attachElement(second);
		releaseFirst();
		expect(list.element).toBe(second);

		const before = list.layoutVersion;
		list.layoutChanged();
		expect(list.layoutVersion).toBe(before + 1);
	});
});
