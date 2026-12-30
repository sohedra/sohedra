import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { drawCombobox } from "../../kit/kit-combobox.js";

describe("Combobox.Clear", () => {
	it("is there only while there is a value, and takes it, the text and itself away", async () => {
		const { log, find, click, focus, focused, text, linesOf } = await drawCombobox({
			value: "Banana",
		});
		expect(linesOf("clear")).toEqual(["x"]);
		await focus("after");
		await click("clear", 0);
		expect(find("clear")).toBeUndefined();
		expect(text()).toBe("");
		expect(focused()).toBe("input");
		expect(log).toEqual(["null:clear-press"]);
	});

	it("comes with a choice, not with a text typed", async () => {
		const { find, focus, type, press } = await drawCombobox();
		await focus("input");
		await type("b");
		expect(find("clear")).toBeUndefined();
		await press("Down");
		await press("Enter");
		expect(find("clear")).toBeDefined();
	});

	it("takes all of several values away", async () => {
		const { log, click, find } = await drawCombobox({
			chips: true,
			root: { multiple: true, defaultValue: ["Apple", "Banana"] },
		});
		await click("clear", 0);
		expect(find("chip Apple")).toBeUndefined();
		expect(log).toEqual(["[]:clear-press"]);
	});

	it.each([{ inside: false }, { inside: true }])(
		"leaves an open list open, without a highlight or a mark, inside=$inside",
		async ({ inside }) => {
			const { click, press, names, highlighted, chosen, focused } = await drawCombobox({
				inside,
				grouped: false,
				value: "Banana",
			});
			await click("trigger", 0);
			await press("Down");
			await click("clear", 0);
			expect(names()).toEqual(["Apple", "Banana", "Cherry"]);
			expect(highlighted()).toEqual([]);
			expect(chosen()).toEqual([]);
			expect(focused()).toBe("input");
		},
	);

	it.each([{ keepMounted: false }, { keepMounted: true }])(
		"gives the trigger focus while the input is in the closed popup, keepMounted=$keepMounted",
		async ({ keepMounted }) => {
			const { click, focused, names } = await drawCombobox({
				inside: true,
				value: "Banana",
				portal: { keepMounted },
			});
			await click("clear", 0);
			expect(focused()).toBe("trigger");
			expect(names()).toBeNull();
		},
	);

	it("is always there with `keepMounted`, and is no stop for Tab", async () => {
		const { find, focus, press, focused } = await drawCombobox({ clear: { keepMounted: true } });
		expect(find("clear")).toBeDefined();
		await focus("input");
		await press("Tab");
		expect(focused()).toBe("after");
	});

	it("does nothing while it is disabled, read-only or kept by the app's own handler", async () => {
		const prevent = (event: SohedraEvent<object>) => event.preventSohedraHandler();
		const pressed: string[] = [];
		for (const props of [
			{ clear: { disabled: true, onPress: () => void pressed.push("clear") } },
			{ root: { disabled: true } },
			{ root: { readOnly: true } },
			{ clear: { onPress: prevent } },
		]) {
			const { log, click, text, focused } = await drawCombobox({ value: "Banana", ...props });
			await click("clear", 0);
			expect(focused()).toBeNull();
			expect(text()).toBe("Banana");
			expect(log).toEqual([]);
		}
		expect(pressed).toEqual([]);
	});
});
