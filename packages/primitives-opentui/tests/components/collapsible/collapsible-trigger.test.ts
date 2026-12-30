import { describe, expect, it } from "vitest";

import { drawCollapsible } from "../../kit/kit-collapsible.js";

describe("Collapsible.Trigger", () => {
	it("opens and closes the panel with a click", async () => {
		const { click, isOpen, told } = await drawCollapsible();
		await click("trigger");
		expect(isOpen()).toBe(true);
		await click("trigger");
		expect(isOpen()).toBe(false);
		expect(told()).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it.each(["Enter", "Space"] as const)("opens and closes the panel with %s", async (key) => {
		const { focus, press, isOpen, focused, told } = await drawCollapsible();
		await focus("trigger");
		await press(key);
		expect(isOpen()).toBe(true);
		await press(key);
		expect(isOpen()).toBe(false);
		expect(focused()).toBe("trigger");
		expect(told()).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it("does nothing while it alone is disabled, and Tab passes it", async () => {
		const { click, focus, press, focused, told } = await drawCollapsible({
			trigger: { disabled: true },
		});
		await click("trigger");
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("after");
		expect(told()).toEqual([]);
	});

	it("doesn't hear the keys or the presses of what is in the panel", async () => {
		const { click, type, press, isOpen, textIn, told } = await drawCollapsible({ open: true });
		await click("note");
		await type("a b");
		await press("Enter");
		expect(textIn("note")).toBe("a b");
		expect(isOpen()).toBe(true);
		expect(told()).toEqual([]);
	});
});
