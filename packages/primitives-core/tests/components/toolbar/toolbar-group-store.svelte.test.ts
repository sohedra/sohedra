// ToolbarGroupStore: disabled with its toolbar or on its own, in its toolbar's orientation.
import { describe, expect, it } from "vitest";

import { ToolbarGroupStore, ToolbarStore } from "../../../src/components/toolbar/index.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

describe("ToolbarGroupStore", () => {
	it("is disabled with its toolbar or on its own, in the toolbar's orientation", () => {
		const props = $state({ disabled: false, orientation: "vertical" as const });
		const toolbar = new ToolbarStore<FakeTypes>(
			() => ({ ...props, loopFocus: undefined, direction: "ltr" }),
			{ order: createFakePlatform().order },
		);
		const groupProps = $state({ disabled: undefined as boolean | undefined });
		const group = new ToolbarGroupStore<FakeTypes>(() => groupProps, { root: toolbar });
		expect(group.state).toEqual({ disabled: false, orientation: "vertical" });
		props.disabled = true;
		expect(group.disabled).toBe(true);
		props.disabled = false;
		groupProps.disabled = true;
		expect(group.state.disabled).toBe(true);
	});
});
