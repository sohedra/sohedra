// Tabs.List on the terminal: the arrows move focus between the enabled tabs along the list's
// orientation, looping at the ends; a disabled tab takes focus too.
import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs.List", () => {
	it("moves focus with Left and Right, around the ends", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(0, 0);
		expect(tabs.focused()).toBe("One");
		tabs.setup.mockInput.pressArrow("right");
		expect(tabs.focused()).toBe("Two");
		tabs.setup.mockInput.pressArrow("right");
		expect(tabs.focused()).toBe("Three");
		tabs.setup.mockInput.pressArrow("right");
		expect(tabs.focused()).toBe("One");
		tabs.setup.mockInput.pressArrow("left");
		expect(tabs.focused()).toBe("Three");
	});

	it("lays the tabs out in a column and moves with Up and Down when vertical", async () => {
		const tabs = await drawTabs({ orientation: "vertical" });
		expect(await tabs.frame()).toBe("One\n\nTwo\n\nThree\nfirst panel");
		await tabs.setup.mockMouse.click(0, 0);
		tabs.setup.mockInput.pressArrow("right");
		expect(tabs.focused()).toBe("One");
		tabs.setup.mockInput.pressArrow("down");
		expect(tabs.focused()).toBe("Two");
	});

	it("activates the tab an arrow focuses with activateOnFocus", async () => {
		const tabs = await drawTabs({ activateOnFocus: true });
		await tabs.setup.mockMouse.click(9, 0);
		tabs.setup.mockInput.pressArrow("right");
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
		expect(tabs.changes.at(-1)?.details.event).toBeUndefined();
	});
});
