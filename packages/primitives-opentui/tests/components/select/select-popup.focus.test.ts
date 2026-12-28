import { MouseButtons } from "@opentui/core/testing";
import { elementOf } from "@sohedra/svelte-opentui";
import { describe, expect, it, vi } from "vitest";

import { drawSelect } from "../../kit/kit-select.svelte.js";
import SelectApp from "./fixtures/select-app.svelte";
import SelectInToolbar from "./fixtures/select-in-toolbar.svelte";
import SelectLabelled from "./fixtures/select-labelled.svelte";
import SelectOpensDialog from "./fixtures/select-opens-dialog.svelte";

const FRUIT = ["Apple", "Banana"].map((label) => ({ value: label.toLowerCase(), label }));

describe("Select.Popup", () => {
	it("has focus itself after a click that opened it without a value", async () => {
		const { click, focused } = await drawSelect(SelectApp, {});
		await click("trigger");
		expect(focused()).toBe("popup");
	});

	it("gives focus to its chosen item as it opens, also past a button above the items", async () => {
		const { click, focused } = await drawSelect(SelectApp, { value: "banana", popupButton: true });
		await click("trigger");
		expect(focused()).toBe("item Banana");
	});

	describe("finalFocus", () => {
		it("takes the element that gets focus once it closed", async () => {
			const { find, props, click, focused } = await drawSelect(SelectApp, {});
			props.popup = { finalFocus: elementOf(find("after")!) };
			await click("trigger");
			await click("item Apple");
			expect(focused()).toBe("after");
		});

		it.each([
			{ name: "an element", gives: "after", to: "after" },
			{ name: "true", gives: true, to: "trigger" },
			{ name: "null", gives: null, to: "trigger" },
		])("as a function that returns $name is called once", async ({ gives, to }) => {
			const select = await drawSelect(SelectApp, {});
			const finalFocus = vi.fn(() =>
				typeof gives === "string" ? elementOf(select.find(gives)!) : gives,
			);
			select.props.popup = { finalFocus };
			await select.click("trigger");
			await select.click("item Apple");
			expect(select.focused()).toBe(to);
			expect(finalFocus).toHaveBeenCalledTimes(1);
		});

		it("as `false` gives the trigger no focus", async () => {
			const { click, listed, focused } = await drawSelect(SelectApp, {
				popup: { finalFocus: false },
			});
			await click("trigger");
			await click("item Apple");
			expect(listed()).toBeNull();
			expect(focused()).toBeNull();
		});

		it("as a function is told whether the mouse or a key closed it", async () => {
			const told: string[] = [];
			const { click, press } = await drawSelect(SelectApp, {
				popup: { finalFocus: (by) => (told.push(by), true) },
			});
			await click("trigger");
			await click("item Apple");
			await press("Enter");
			await press("Escape");
			await press("Down");
			await press("Enter");
			expect(told).toEqual(["mouse", "keyboard", "keyboard"]);
		});
	});

	describe("focus that an item's own handler moved", () => {
		it("stays there in a multiple select", async () => {
			const select = await drawSelect(SelectApp, {
				root: { multiple: true, modal: false },
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: () => select.find("after")!.focus() },
				})),
			});
			await select.click("trigger");
			await select.click("item Banana");
			expect(select.focused()).toBe("after");
		});

		it("stays there as the choice closes the popup", async () => {
			const select = await drawSelect(SelectApp, {
				items: FRUIT.map((item) => ({
					...item,
					props: { onPress: () => select.find("after")!.focus() },
				})),
			});
			await select.click("trigger");
			await select.click("item Banana");
			expect(select.listed()).toBeNull();
			expect(select.focused()).toBe("after");
		});
	});

	it("gives focus back to the trigger once a dialog that a chosen item opened is closed", async () => {
		const { click, press, linesOf, listed, focused } = await drawSelect(SelectOpensDialog, {});
		await click("trigger");
		await click("item New list");
		expect(listed()).toBeNull();
		expect(linesOf("dialog")).toEqual(["Name the list", "Done"]);
		expect(focused()).toBe("done");
		await press("Escape");
		expect(linesOf("dialog")).toBeNull();
		expect(focused()).toBe("trigger");
	});
});

describe("Select.Label", () => {
	it("puts focus on the trigger when it is pressed, and doesn't open the select", async () => {
		const { click, focused, listed } = await drawSelect(SelectLabelled, {});
		await click("label");
		expect(focused()).toBe("trigger");
		expect(listed()).toBeNull();
	});

	it("leaves focus to a control in it that is pressed", async () => {
		const { log, click, focused } = await drawSelect(SelectLabelled, {});
		await click("help");
		expect(log).toEqual(["pressed:help"]);
		expect(focused()).toBe("help");
	});

	it("leaves focus where it is when a disabled button in it is pressed", async () => {
		const { click, focused } = await drawSelect(SelectLabelled, {});
		await click("off");
		expect(focused()).toBeNull();
	});

	it("does nothing for the right button", async () => {
		const { act, mouse, boxOf, focused } = await drawSelect(SelectLabelled, {});
		const [x, y] = boxOf("label");
		await act(() => mouse.click(x, y, MouseButtons.RIGHT));
		expect(focused()).toBeNull();
	});

	it("of a disabled select gives it no focus", async () => {
		const { click, focused } = await drawSelect(SelectLabelled, { disabled: true });
		await click("label");
		expect(focused()).toBeNull();
	});
});

describe("Select.Trigger as a toolbar's button", () => {
	it("opens, and the keys of its popup leave the toolbar where it is", async () => {
		const { press, focus, listed, highlighted, focused } = await drawSelect(SelectInToolbar, {});
		await focus("bold");
		await press("Right");
		expect(focused()).toBe("trigger");
		await press("Enter");
		expect(listed()).not.toBeNull();
		await press("Down");
		expect(highlighted()).toEqual(["14"]);
		await press("End");
		expect(highlighted()).toEqual(["18"]);
		await press("Home");
		expect(highlighted()).toEqual(["12"]);
		await press("Escape");
		expect(focused()).toBe("trigger");
		await press("Right");
		expect(focused()).toBe("link");
	});

	it("can still have focus while it is disabled, and doesn't open", async () => {
		const { press, focus, click, listed, focused } = await drawSelect(SelectInToolbar, {
			disabled: true,
		});
		await focus("bold");
		await press("Right");
		expect(focused()).toBe("trigger");
		await press("Enter");
		await press("Down");
		await click("trigger");
		expect(listed()).toBeNull();
	});
});
