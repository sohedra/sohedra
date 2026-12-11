// Tabs.Root on the terminal: the first enabled tab is active, and a change carries the terminal's
// event and the direction the cells the tabs sit in give.
import { MouseEvent, KeyEvent } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs.Root", () => {
	it("starts on the first tab", async () => {
		const tabs = await drawTabs();
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
		expect(tabs.changes.map(({ value, details }) => [value, details.reason])).toEqual([
			["one", "initial"],
		]);
	});

	it("passes the click with a change, and its direction from the tabs' columns", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(9, 0);
		const { value, details } = tabs.changes.at(-1)!;
		expect(value).toBe("three");
		expect(details.event).toBeInstanceOf(MouseEvent);
		expect(details.activationDirection).toBe("right");
	});

	it("passes the key with a change, and its direction", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(9, 0);
		tabs.setup.mockInput.pressArrow("right");
		tabs.setup.mockInput.pressKey(" ");
		const { value, details } = tabs.changes.at(-1)!;
		expect(value).toBe("one");
		expect(details.event).toBeInstanceOf(KeyEvent);
		expect(details.activationDirection).toBe("left");
	});
});
