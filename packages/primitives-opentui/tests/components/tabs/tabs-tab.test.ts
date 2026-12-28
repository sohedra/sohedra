// Tabs.Tab on the terminal: a click with the left button, Enter and Space activate it; a disabled
// tab takes focus but never activates.
import { MouseButton } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { drawTabs } from "../../kit/kit-tabs.js";

describe("Tabs.Tab", () => {
	it("gives its content its state", async () => {
		const tabs = await drawTabs({ marks: true });
		expect((await tabs.frame()).split("\n")[0]).toBe("ONE Two Three");
	});

	it("activates on a left click, not on another button", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(9, 0, MouseButton.RIGHT);
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
		await tabs.setup.mockMouse.click(9, 0);
		expect(await tabs.frame()).toBe("One Two Three\nthird panel");
	});

	it("activates only when the press ends on the tab it started on", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.drag(0, 0, 9, 0);
		expect(tabs.changes.map(({ value }) => value)).toEqual(["one"]);
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
	});

	it("activates on an arrow after another button was pressed on it and released elsewhere", async () => {
		const tabs = await drawTabs({ activateOnFocus: true });
		const { mockMouse, mockInput } = tabs.setup;
		await mockMouse.moveTo(9, 0);
		await mockMouse.drag(9, 0, 20, 4, MouseButton.RIGHT);
		await mockMouse.click(0, 0);
		mockInput.pressArrow("left");
		expect(await tabs.frame()).toBe("One Two Three\nthird panel");
	});

	it("activates on Enter and on Space, once focused", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(9, 0);
		tabs.setup.mockInput.pressArrow("right");
		tabs.setup.mockInput.pressKey(" ");
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
		tabs.setup.mockInput.pressArrow("left");
		tabs.setup.mockInput.pressEnter();
		expect(await tabs.frame()).toBe("One Two Three\nthird panel");
	});

	it("renders with the user's id, and with one of its own without it", async () => {
		const tabs = await drawTabs({ firstId: "mine" });
		await tabs.setup.mockMouse.click(0, 0);
		expect(tabs.setup.renderer.currentFocusedRenderable?.id).toBe("mine");
		await tabs.setup.mockMouse.click(9, 0);
		expect(tabs.setup.renderer.currentFocusedRenderable?.id).toMatch(/^sohedra-/);
	});

	it("is known to the tabs' store by the user's id", async () => {
		const tabs = await drawTabs({ firstId: "mine", ids: true });
		expect((await tabs.frame()).split("\n").at(-1)).toBe("mine");
	});

	it("takes focus but stays inactive while disabled", async () => {
		const tabs = await drawTabs();
		await tabs.setup.mockMouse.click(4, 0);
		expect(tabs.focused()).toBe("Two");
		tabs.setup.mockInput.pressEnter();
		expect(await tabs.frame()).toBe("One Two Three\nfirst panel");
	});
});
