// ToolbarItemStore: disabled with its toolbar, its group or on its own, focusable when disabled
// unless it opts out, and the metadata the toolbar's navigation reads.
import { describe, expect, it } from "vitest";

import {
	ToolbarGroupStore,
	ToolbarItemStore,
	ToolbarStore,
} from "../../../src/components/toolbar/index.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

const FOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: true };
const UNFOCUSABLE_DISABLED = { disabled: true, focusableWhenDisabled: false };

describe("ToolbarItemStore", () => {
	it("disables its groups and items, which can also disable themselves", () => {
		const props = $state({ disabled: false });
		const store = new ToolbarStore<FakeTypes>(
			() => ({ ...props, orientation: undefined, loopFocus: undefined, direction: "ltr" }),
			{ order: createFakePlatform().order },
		);
		const groupProps = $state({ disabled: undefined as boolean | undefined });
		const group = new ToolbarGroupStore<FakeTypes>(() => groupProps, { root: store });
		const itemProps = $state({
			disabled: undefined as boolean | undefined,
			focusableWhenDisabled: undefined as boolean | undefined,
		});
		const item = new ToolbarItemStore<FakeTypes>(() => itemProps, { root: store, group });

		expect(item.state).toEqual({ disabled: false, orientation: "horizontal", focusable: true });
		groupProps.disabled = true;
		expect(item.disabled).toBe(true);
		groupProps.disabled = false;
		props.disabled = true;
		expect(group.disabled).toBe(true);
		expect(item.metadata).toEqual(FOCUSABLE_DISABLED);
		props.disabled = false;
		itemProps.disabled = true;
		itemProps.focusableWhenDisabled = false;
		expect(item.metadata).toEqual(UNFOCUSABLE_DISABLED);
		expect(item.state.focusable).toBe(false);
	});

	it("takes its place in the toolbar's items in render order", () => {
		const store = new ToolbarStore<FakeTypes>(
			() => ({ disabled: false, orientation: undefined, loopFocus: undefined, direction: "ltr" }),
			{ order: createFakePlatform().order },
		);
		const props = { disabled: undefined, focusableWhenDisabled: undefined };
		const first = new ToolbarItemStore<FakeTypes>(() => props, { root: store, group: null });
		const second = new ToolbarItemStore<FakeTypes>(() => props, { root: store, group: null });
		expect([first.entry.index, second.entry.index]).toEqual([0, 1]);
	});
});
