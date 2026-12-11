// TabsTabStore: the id it registers, when a click, a focus or a press activates a tab, and when the
// selected tab takes the list's tab stop.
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
import {
	createFakePlatform,
	fakeElement,
	moveFocus,
	type FakeTypes,
} from "../../kit/kit-fake-platform.js";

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
			focus: platform.focus.record,
		});
		indicator = new TabsIndicatorStore<FakeTypes>({ list });
	});
	flushSync();
	return { platform, root, list, tab, indicator, rootProps, tabProps };
}

describe("TabsTabStore", () => {
	it("registers the id its element renders with, its own id before the first effects", () => {
		const { tab } = setup();
		expect(tab.metadata.id).toBe("t1");
		effectRoot(() => tab.connect());
		flushSync();
		expect(tab.metadata.id).toBe(undefined);
		const release = tab.renderedId.claim({}, "custom");
		expect(tab.metadata.id).toBe("custom");
		release();
		expect(tab.metadata.id).toBe(undefined);
	});

	describe("activation", () => {
		it("activates on click unless active or disabled", () => {
			const { tab, rootProps, tabProps } = setup();
			expect(tab.clickActivates).toBe(true);
			rootProps.value = 1;
			expect(tab.clickActivates).toBe(false);
			rootProps.value = 0;
			tabProps.disabled = true;
			expect(tab.clickActivates).toBe(false);
		});

		it("activates on focus with activateOnFocus, unless a secondary-button press focused it", () => {
			expect(setup().tab.focusActivates).toBe(false);
			const { tab } = setup({ activateOnFocus: true });
			expect(tab.focusActivates).toBe(true);
			expect(tab.pressStarted(2)).toBe(true);
			expect(tab.focusActivates).toBe(false);
			tab.pressEnded();
			expect(tab.pressStarted(0)).toBe(true);
			expect(tab.focusActivates).toBe(true);
		});
	});

	describe("the tab stop", () => {
		it("takes the highlight when selected from outside, unless focus is in the list or it is disabled", () => {
			const { platform, tab, list, rootProps, tabProps } = setup();
			const listElement = fakeElement("list");
			list.attachElement(listElement);
			list.roving.highlight(0);
			rootProps.value = 1;
			moveFocus(platform, fakeElement("tab 0", listElement));
			platform.scheduler.runMicrotasks();
			tab.syncHighlight(1);
			expect(list.roving.highlightedIndex).toBe(0);
			moveFocus(platform, fakeElement("outside"));
			platform.scheduler.runMicrotasks();
			tab.syncHighlight(1);
			expect(list.roving.highlightedIndex).toBe(1);

			list.roving.highlight(0);
			tabProps.disabled = true;
			tab.syncHighlight(1);
			expect(list.roving.highlightedIndex).toBe(0);
		});

		it("leaves the highlight to the composite after a key went down on it", () => {
			const { tab, list, rootProps } = setup();
			rootProps.value = 1;
			tab.keyDown();
			tab.syncHighlight(1);
			expect(list.roving.highlightedIndex).toBe(0);
		});
	});
});
