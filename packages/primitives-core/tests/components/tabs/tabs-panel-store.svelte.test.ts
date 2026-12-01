// TabsPanelStore: open while its tab is active, hidden once its presence has ended, rendered while
// hidden with keepMounted, and its id known to the root while it is shown or kept mounted.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { TabsPanelStore, TabsStore } from "../../../src/components/tabs/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { root as effectRoot } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

function setup(keepMounted?: boolean) {
	const platform = createFakePlatform({ order: { compare: () => 0 } });
	const rootProps = $state({
		value: 0 as unknown,
		defaultValue: undefined,
		onValueChange: undefined,
		orientation: undefined,
	});
	const panelProps = $state({ value: 0 as unknown, keepMounted });
	let root!: TabsStore<FakeTypes>;
	let panel!: TabsPanelStore<FakeTypes>;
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
		panel = new TabsPanelStore<FakeTypes>(() => panelProps, {
			root,
			id: "panel-0",
			scheduler: platform.scheduler,
		});
		panel.connect();
	});
	flushSync();
	/** Selects `value` and lets the panel's presence finish. */
	const select = (value: unknown) => {
		rootProps.value = value;
		flushSync();
		platform.scheduler.runFrames();
		flushSync();
		if (panel.presence.transitionStatus === "ending") panel.presence.complete();
		flushSync();
	};
	return { root, panel, select };
}

describe("TabsPanelStore", () => {
	it("is open and shown while its tab is active, and hidden once its presence has ended", () => {
		const { panel, select } = setup();
		expect(panel.open).toBe(true);
		expect(panel.hidden).toBe(false);
		expect(panel.rendered).toBe(true);

		select(1);
		expect(panel.open).toBe(false);
		expect(panel.hidden).toBe(true);
		expect(panel.rendered).toBe(false);
		expect(panel.state.hidden).toBe(true);
	});

	it("stays rendered while hidden with keepMounted", () => {
		const { panel, select } = setup(true);
		select(1);
		expect(panel.hidden).toBe(true);
		expect(panel.rendered).toBe(true);
	});

	it("names itself to the root while shown, and while hidden only with keepMounted", () => {
		const shown = setup();
		expect(shown.root.panelIdFor(0)).toBe("panel-0");
		shown.select(1);
		expect(shown.root.panelIdFor(0)).toBe(undefined);

		const kept = setup(true);
		kept.select(1);
		expect(kept.root.panelIdFor(0)).toBe("panel-0");
	});
});
