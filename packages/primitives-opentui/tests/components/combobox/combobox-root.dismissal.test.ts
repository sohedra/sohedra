import { describe, expect, it } from "vitest";

import { drawCombobox } from "../../kit/kit-combobox.js";

describe("Combobox.Root", () => {
	describe("a press outside", () => {
		it("closes without choosing, and presses what it lands on", async () => {
			const { app, log, click, press, names } = await drawCombobox({ value: "Apple" });
			await click("input");
			await press("Down");
			await click("after");
			expect(names()).toBeNull();
			expect(app.held().value).toBe("Apple");
			expect(log).toEqual(["true:input-press", "false:outside-press", "pressed:after"]);
		});

		it("doesn't press what is below with `modal`, which leaves the input and its group usable", async () => {
			const { log, click, names, focused } = await drawCombobox({ root: { modal: true } });
			await click("input");
			await click("input");
			expect(names()).not.toBeNull();
			expect(focused()).toBe("input");
			await click("after");
			expect(names()).toBeNull();
			expect(log).toEqual(["true:input-press", "false:outside-press"]);
		});

		it("scrolls the page behind it only without `modal`", async () => {
			for (const modal of [true, false]) {
				const seen: string[] = [];
				const { act, mouse, click, find } = await drawCombobox({ root: { modal } });
				find("page")!.onMouseScroll = () => void seen.push("wheel");
				await click("input");
				await act(() => mouse.scroll(35, 15, "down"));
				expect(seen).toEqual(modal ? [] : ["wheel"]);
			}
		});
	});

	it("stays open for a press on its own parts beside the popup", async () => {
		const { log, click, names, focused } = await drawCombobox({
			chips: true,
			root: { multiple: true, defaultValue: ["Apple"] },
		});
		await click("input");
		for (const [id, dx] of [
			["group", 29],
			["chips", 6],
			["chip Apple", 0],
			["input", 2],
		] as const) {
			await click(id, dx);
			expect(names()).not.toBeNull();
			expect(focused()).toBe("input");
		}
		expect(log).toEqual(["true:input-press"]);
	});

	it("stays open for a press on a chip in no group", async () => {
		const { log, click, names } = await drawCombobox({
			grouped: false,
			chips: true,
			root: { multiple: true, defaultValue: ["Apple"] },
		});
		await click("input");
		await click("chip Apple", 0);
		expect(names()).not.toBeNull();
		expect(log).toEqual(["true:input-press"]);
	});

	it("asks once to close for a press on a trigger in no group, and not for one on the input", async () => {
		const { log, click } = await drawCombobox({ grouped: false, open: true, keepsOpen: true });
		await click("trigger");
		await click("input");
		expect(log).toEqual(["false:trigger-press"]);
	});

	describe("Escape", () => {
		it("closes without choosing, and puts the value's text back", async () => {
			const { log, focus, type, press, names, text, focused } = await drawCombobox({
				value: "Banana",
			});
			await focus("input");
			await type("x");
			await press("Escape");
			expect(names()).toBeNull();
			expect(text()).toBe("Banana");
			expect(focused()).toBe("input");
			expect(log).toEqual(["true:input-change", "false:escape-key"]);
		});

		it("on the closed one empties the value and the text", async () => {
			const { log, focus, press, text } = await drawCombobox({ value: "Banana" });
			await focus("input");
			await press("Escape");
			expect(text()).toBe("");
			expect(log).toEqual(["null:escape-key"]);
		});

		it("is kept by a key listener of the app that stops it", async () => {
			const { log, setup, click, press, names } = await drawCombobox();
			setup.renderer.keyInput.prependListener("keypress", (key) => {
				if (key.name === "escape") {
					key.stopPropagation();
				}
			});
			await click("input");
			await press("Escape");
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:input-press"]);
		});
	});

	describe("Tab", () => {
		it("closes without choosing the highlighted item, and goes on past the input", async () => {
			const { app, log, focus, press, names, focused } = await drawCombobox();
			await focus("input");
			await press("Down");
			await press("Tab");
			expect(names()).toBeNull();
			expect(focused()).toBe("after");
			expect(app.held().value).toBeNull();
			expect(log).toEqual(["true:list-navigation", "false:focus-out"]);
		});

		it("with Shift goes back past the input, and closes too", async () => {
			const { log, focus, press, names, focused } = await drawCombobox();
			await focus("input");
			await press("Down");
			await press("Tab", { shift: true });
			expect(names()).toBeNull();
			expect(focused()).toBe("before");
			expect(log).toEqual(["true:list-navigation", "false:focus-out"]);
		});

		it.each([{ inside: false }, { inside: true }])(
			"goes from the input to the controls in the popup and back, with inside=$inside",
			async ({ inside }) => {
				const { log, focus, press, focused, names } = await drawCombobox({
					inside,
					popupButton: true,
					popupField: true,
				});
				await focus(inside ? "trigger" : "input");
				await press("Down");
				await press("Tab");
				expect(focused()).toBe("note");
				await press("Tab");
				expect(focused()).toBe("add");
				await press("Tab", { shift: true });
				await press("Tab", { shift: true });
				expect(focused()).toBe("input");
				expect(names()).not.toBeNull();
				expect(log).toEqual(["true:list-navigation"]);
				await press("Tab");
				await press("Tab");
				await press("Tab");
				expect(names()).toBeNull();
				expect(focused()).toBe("after");
				expect(log.at(-1)).toBe("false:focus-out");
			},
		);

		it("stays in the popup of a modal one with the input in it", async () => {
			const { focus, press, focused, names } = await drawCombobox({
				inside: true,
				popupButton: true,
				root: { modal: true },
			});
			await focus("trigger");
			await press("Enter");
			await press("Tab");
			expect(focused()).toBe("add");
			await press("Tab");
			expect(focused()).toBe("input");
			await press("Tab", { shift: true });
			expect(focused()).toBe("add");
			expect(names()).not.toBeNull();
		});
	});
});
