// TabsIndicatorStore: what the indicator shows from a measurement of the active tab, and when it
// renders.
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

describe("TabsIndicatorStore", () => {
	it("shows the measured tab's position and size once it has a size", () => {
		const { indicator } = setup();
		expect(indicator.rendered).toBe(true);
		expect(indicator.state.activeTabPosition).toBe(null);
		expect(indicator.displayed).toBe(false);

		indicator.measured({
			left: 10,
			top: 2,
			width: 0,
			height: 20,
			scrollWidth: 200,
			scrollHeight: 24,
		});
		expect(indicator.displayed).toBe(false);

		indicator.measured({
			left: 10,
			top: 2,
			width: 50,
			height: 20,
			scrollWidth: 200,
			scrollHeight: 24,
		});
		expect(indicator.displayed).toBe(true);
		expect(indicator.state.activeTabPosition).toEqual({ left: 10, right: 140, top: 2, bottom: 2 });
		expect(indicator.state.activeTabSize).toEqual({ width: 50, height: 20 });
	});

	it("renders nothing while no value is selected", () => {
		const { indicator, rootProps } = setup();
		rootProps.value = null;
		expect(indicator.rendered).toBe(false);
	});
});
