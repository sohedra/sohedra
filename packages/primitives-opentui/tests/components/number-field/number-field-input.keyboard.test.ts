import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it } from "vitest";

import { drawNumberField } from "../../kit/kit-number-field.js";

describe("NumberField.Input", () => {
	it("steps up and down with the arrows, telling the app and committing each time", async () => {
		const { focus, press, text, told } = await drawNumberField({ defaultValue: 5 });
		await focus("input");
		await press("Up");
		expect(told()).toEqual(["6:keyboard", "commit 6:keyboard"]);
		await press("Down");
		await press("Down");
		expect(text()).toBe("4");
	});

	it.each([
		{ name: "10 with Shift", root: {}, held: { shift: true }, up: "15" },
		{ name: "0.1 with Alt", root: {}, held: { meta: true }, up: "5.1" },
		{ name: "`step`", root: { step: 3 }, held: {}, up: "8" },
		{ name: "`largeStep` with Shift", root: { largeStep: 20 }, held: { shift: true }, up: "25" },
		{ name: "`smallStep` with Alt", root: { smallStep: 0.25 }, held: { meta: true }, up: "5.25" },
		{ name: '1 with step="any"', root: { step: "any" as const }, held: {}, up: "6" },
	])("steps by $name", async ({ root, held, up }) => {
		const { focus, press, value } = await drawNumberField({ defaultValue: 5, ...root });
		await focus("input");
		await press("Up", held);
		expect(value()).toBe(up);
		await press("Down", held);
		expect(value()).toBe("5");
	});

	it("adds decimals without what floating point adds to them", async () => {
		const { focus, press, value } = await drawNumberField({ defaultValue: 0.1, step: 0.1 });
		await focus("input");
		await press("Up");
		await press("Up");
		expect(value()).toBe("0.3");
	});

	it("goes to the next step of the grid from `min` with `snapOnStep`", async () => {
		const { focus, press, value } = await drawNumberField({
			defaultValue: 4,
			min: 2,
			step: 5,
			snapOnStep: true,
		});
		await focus("input");
		await press("Up");
		expect(value()).toBe("7");
		await press("Up");
		expect(value()).toBe("12");
	});

	it("goes to its bounds with Home and End, where it has them", async () => {
		const { focus, press, value } = await drawNumberField({ defaultValue: 5, min: 1, max: 9 });
		await focus("input");
		await press("End");
		expect(value()).toBe("9");
		await press("Home");
		expect(value()).toBe("1");
	});

	it("moves the caret with Home and End, where it has no bounds", async () => {
		const { focus, press, caret, told } = await drawNumberField({ defaultValue: 125 });
		await focus("input");
		await press("Home");
		expect(caret()).toBe(0);
		await press("End");
		expect(caret()).toBe(3);
		expect(told()).toEqual([]);
	});

	it("stops at its bounds, and commits nothing there", async () => {
		const { focus, press, value, told } = await drawNumberField({ defaultValue: 8, max: 10 });
		await focus("input");
		await press("Up", { shift: true });
		expect(value()).toBe("10");
		told();
		await press("Up");
		expect(told()).toEqual([]);
	});

	it("starts an empty field at 0, or at the bound closest to it", async () => {
		const empty = await drawNumberField();
		await empty.focus("input");
		await empty.press("Up");
		expect(empty.value()).toBe("0");
		const bounded = await drawNumberField({ min: 3 });
		await bounded.focus("input");
		await bounded.press("Down");
		expect(bounded.value()).toBe("3");
	});

	it("steps from the text being typed", async () => {
		const { enter, press, text } = await drawNumberField({ defaultValue: 5 });
		await enter("41");
		await press("Left");
		await press("Up");
		expect(text()).toBe("42");
	});

	it("submits its form with Enter, the text as it was typed", async () => {
		const { enter, press, told } = await drawNumberField();
		await enter("1200");
		told();
		await press("Enter");
		expect(told()).toEqual(['submit:{"amount":1200,"note":""}']);
	});

	it.each([
		{
			how: "preventDefault",
			prevent: (key: SohedraEvent<{ preventDefault(): void }>) => key.preventDefault(),
		},
		{
			how: "preventSohedraHandler",
			prevent: (key: SohedraEvent<object>) => key.preventSohedraHandler(),
		},
	])("doesn't step for an app that calls $how", async ({ prevent }) => {
		const { focus, press, value, told } = await drawNumberField({
			defaultValue: 5,
			input: { onKeyDown: prevent },
		});
		await focus("input");
		await press("Up");
		expect(value()).toBe("5");
		expect(told()).toEqual([]);
	});
});
