// Tabs.Panel on the terminal: only the active tab's panel is drawn, and a hidden panel leaves at
// once, with no exit animation to wait for, unless it is kept mounted.
import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs.Panel", () => {
	it("draws the active tab's panel and drops the one it replaces", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(9, 0);
		expect(await tabs.frame()).toBe("One Two Three\nthird panel");
	});

	it("keeps a hidden panel mounted but not drawn with keepMounted", async () => {
		const tabs = await drawTabs({ keepMounted: true });
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
		await tabs.setup.mockMouse.click(9, 0);
		expect(await tabs.frame()).toBe("One Two Three\nthird panel");
	});
});
