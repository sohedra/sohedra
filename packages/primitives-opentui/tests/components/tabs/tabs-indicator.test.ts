// Tabs.Indicator on the terminal: placed over the active tab from its measured cells, it follows a
// change of tab, and its content gets the indicator's state. It moves a frame after the layout it
// measures, so each test draws twice.
import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs.Indicator", () => {
	it("sits under the active tab, its width from the tab's", async () => {
		const tabs = await drawTabs({ marks: true });
		await tabs.frame();
		expect(await tabs.frame()).toBe("ONE Two Three\n^^^\nfirst panel");
	});

	it("follows the active tab", async () => {
		const tabs = await drawTabs({ marks: true });
		await tabs.frame();
		await tabs.setup.mockMouse.click(9, 0);
		await tabs.frame();
		expect(await tabs.frame()).toBe("One Two THREE\n        ^^^^^\nthird panel");
	});

	it("measures from inside a bordered, padded list", async () => {
		const tabs = await drawTabs({ marks: true, bordered: true });
		await tabs.frame();
		const [, tabRow, mark] = (await tabs.frame()).split("\n");
		expect(mark!.indexOf("^^^")).toBe(tabRow!.indexOf("ONE"));
	});
});
