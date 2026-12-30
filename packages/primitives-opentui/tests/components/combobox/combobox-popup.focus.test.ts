import { describe, expect, it } from "vitest";

import { drawCombobox } from "../../kit/kit-combobox.js";

describe("Combobox.Popup", () => {
	it("leaves focus with an input beside it, and gives it to one in it, empty", async () => {
		const beside = await drawCombobox();
		await beside.click("trigger", 0);
		expect(beside.focused()).toBe("input");
		const { click, focused, text } = await drawCombobox({ inside: true, value: "Banana" });
		await click("trigger");
		expect(focused()).toBe("input");
		expect(text()).toBe("");
	});

	describe("with the input in it, gives the trigger focus back", () => {
		it("after a choice by a key or by the mouse", async () => {
			const { focus, press, click, focused, linesOf } = await drawCombobox({ inside: true });
			await focus("trigger");
			await press("Enter");
			await press("Down");
			await press("Enter");
			expect(focused()).toBe("trigger");
			await click("trigger");
			await click("item Banana");
			expect(focused()).toBe("trigger");
			expect(linesOf("value")).toEqual(["Banana"]);
		});

		it("after Escape, and drops what was typed", async () => {
			const { app, focus, press, type, focused, names, text } = await drawCombobox({
				inside: true,
				value: "Banana",
			});
			await focus("trigger");
			await press("Enter");
			await type("ap");
			await press("Escape");
			expect(focused()).toBe("trigger");
			expect(app.held().value).toBe("Banana");
			await press("Enter");
			expect(text()).toBe("");
			expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
		});

		it("after a press beside the popup that lands on nothing that takes focus", async () => {
			const { click, focused, names } = await drawCombobox({ inside: true });
			await click("trigger");
			await click("page", 35);
			expect(names()).toBeNull();
			expect(focused()).toBe("trigger");
		});
	});

	describe("keeps focus with the input", () => {
		it.each([
			{ on: "the popup", id: "popup", inside: true },
			{ on: "the popup", id: "popup", inside: false },
			{ on: "the list", id: "list", inside: true },
			{ on: "a group's label", id: "group Red", inside: true },
			{ on: "a disabled item", id: "item Cherry", inside: false },
		])("while $on is pressed, inside=$inside", async ({ id, inside }) => {
			const { click, focused, names } = await drawCombobox({
				inside,
				items: [{ name: "Red", items: ["Cherry"] }],
				itemProps: () => ({ disabled: true }),
			});
			await click("trigger", 0);
			await click(id, 0);
			expect(focused()).toBe("input");
			expect(names()).not.toBeNull();
		});

		it("as the popup is pressed while a control in it has focus", async () => {
			const { click, focus, press, focused } = await drawCombobox({ popupButton: true });
			await focus("input");
			await press("Down");
			await press("Tab");
			expect(focused()).toBe("add");
			await click("popup", 0);
			expect(focused()).toBe("input");
		});

		it("as the app gives it to the popup itself", async () => {
			const { click, focus, focused } = await drawCombobox({ inside: true });
			await click("trigger");
			await focus("popup");
			expect(focused()).toBe("input");
		});
	});

	describe("a control of the app in it", () => {
		it("has its own keys, and leaves the highlight where it is", async () => {
			const { log, focus, press, focused, highlighted, names } = await drawCombobox({
				popupButton: true,
			});
			await focus("input");
			await press("Down");
			await press("Tab");
			expect(focused()).toBe("add");
			await press("Down");
			await press("Enter");
			expect(highlighted()).toEqual(["Apple"]);
			expect(names()).not.toBeNull();
			expect(log).toEqual(["true:list-navigation", "pressed:add"]);
		});

		it("that is a text field takes what is typed, and the input and the list don't", async () => {
			const { focus, press, type, textIn, text, names } = await drawCombobox({ popupField: true });
			await focus("input");
			await press("Down");
			await press("Tab");
			await type("two b");
			await press("Home");
			await press("Back");
			expect(textIn("note")).toBe("two b");
			expect(text()).toBe("");
			expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
		});

		it("that is a text field in an item keeps Home, and leaves the arrows to the list", async () => {
			const { focus, press, type, textIn, highlighted, focused } = await drawCombobox({
				inside: true,
				noted: true,
			});
			await focus("trigger");
			await press("Enter");
			await press("Tab");
			expect(focused()).toBe("note Apple");
			await type("b");
			await press("Home");
			await type("a");
			expect(textIn("note Apple")).toBe("ab");
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toHaveLength(1);
			expect(focused()).toBe("input");
		});

		it("takes no focus from what the app gave it to as the popup closed", async () => {
			const { props, find, focus, press, focused } = await drawCombobox({ popupButton: true });
			props.onClosed = () => find("after")!.focus();
			await focus("input");
			await press("Down");
			await press("Tab");
			await press("Escape");
			expect(focused()).toBe("after");
		});

		it.each([{ inside: false }, { inside: true }])(
			"gives focus back as Escape closes the popup from it, inside=$inside",
			async ({ inside }) => {
				const { log, focus, press, focused } = await drawCombobox({ inside, popupButton: true });
				await focus(inside ? "trigger" : "input");
				await press("Down");
				await press("Tab");
				await press("Escape");
				expect(focused()).toBe(inside ? "trigger" : "input");
				expect(log).toEqual(["true:list-navigation", "false:escape-key"]);
			},
		);

		it("gives focus back as the app closes the popup from it", async () => {
			const { app, focus, press, act, focused } = await drawCombobox({ popupButton: true });
			await focus("input");
			await press("Down");
			await press("Tab");
			await act(app.close);
			expect(focused()).toBe("input");
		});

		it("takes no focus as the popup closes that the app opened while nothing had it", async () => {
			const { app, act, press, focused, names } = await drawCombobox();
			await act(() => app.setOpen(true));
			expect(names()).not.toBeNull();
			await press("Escape");
			expect(names()).toBeNull();
			expect(focused()).toBeNull();
		});

		it("gives focus to a press outside that takes it, not back to the input", async () => {
			const { focus, press, click, focused, names } = await drawCombobox({ popupButton: true });
			await focus("input");
			await press("Down");
			await press("Tab");
			await click("after");
			expect(names()).toBeNull();
			expect(focused()).toBe("after");
		});
	});

	describe("`initialFocus`", () => {
		it("`false` leaves focus where it is", async () => {
			const { click, focused } = await drawCombobox({
				inside: true,
				popup: { initialFocus: false },
			});
			await click("trigger");
			expect(focused()).toBe("trigger");
		});

		it("can be a function, told how the popup opened", async () => {
			const told: string[] = [];
			const combobox = await drawCombobox({
				inside: true,
				popupButton: true,
				popup: {
					initialFocus: (how) => {
						told.push(how);
						return true;
					},
				},
			});
			await combobox.click("trigger");
			await combobox.press("Escape");
			await combobox.press("Enter");
			expect(told).toEqual(["mouse", "keyboard"]);
			expect(combobox.focused()).toBe("input");
		});
	});

	describe("`finalFocus`", () => {
		it("`false` gives focus to nothing as the popup with it closes", async () => {
			const { click, press, focused } = await drawCombobox({
				inside: true,
				popup: { finalFocus: false },
			});
			await click("trigger");
			await press("Escape");
			expect(focused()).toBeNull();
		});

		it("is told how the popup closed", async () => {
			const told: string[] = [];
			const { click, press, focused } = await drawCombobox({
				inside: true,
				popup: {
					finalFocus: (how) => {
						told.push(how);
						return true;
					},
				},
			});
			await click("trigger");
			await press("Escape");
			await click("trigger");
			await click("item Apple");
			expect(told).toEqual(["keyboard", "mouse"]);
			expect(focused()).toBe("trigger");
		});
	});
});
