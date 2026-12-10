// MenuGroupStore: the label slot it is labelled by, and whether the menu's filter hides it.
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import { MenuGroupStore } from "../../../src/components/menu/index.js";
import { root } from "../../kit/kit-effects.svelte.js";

function setup(filter: { isGroupHidden(group: object): boolean } | null = null) {
	const group = new MenuGroupStore({ labelId: "group-label", filter });
	onTestFinished(root(() => group.connect()));
	flushSync();
	return group;
}

describe("MenuGroupStore", () => {
	it("assumes its reserved label id before its first effects, then names what a label claims", () => {
		const group = new MenuGroupStore({ labelId: "group-label", filter: null });
		expect(group.labelClaim.current).toBe("group-label");
		onTestFinished(root(() => group.connect()));
		flushSync();
		expect(group.labelClaim.current).toBeUndefined();
		group.labelClaim.claim({}, "custom-label");
		expect(group.labelClaim.current).toBe("custom-label");
	});

	it("hides only when its menu's filter left it no items", () => {
		expect(setup().filterHidden).toBe(false);
		const group = setup({ isGroupHidden: () => false });
		expect(group.filterHidden).toBe(false);
		// The filter knows the group by its identity: its items join with it.
		const other = setup({ isGroupHidden: (g) => g === group });
		expect(other.filterHidden).toBe(false);
		const self: MenuGroupStore = new MenuGroupStore({
			labelId: "x",
			filter: { isGroupHidden: (g): boolean => g === self },
		});
		expect(self.filterHidden).toBe(true);
	});
});
