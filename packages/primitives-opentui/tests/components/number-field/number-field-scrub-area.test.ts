import { type MouseButton, MouseButtons } from "@opentui/core/testing";
import { describe, expect, it } from "vitest";

import { type AppProps, drawNumberField } from "../../kit/kit-number-field.js";

const SCRUBBING = "Amount <>";

describe("NumberField.ScrubArea", () => {
	it("steps by each cell the mouse moves, and commits once let go", async () => {
		const { hold, moveTo, letGo, told, focused, linesOf } = await drawNumberField({
			defaultValue: 5,
		});
		await hold("area");
		expect(focused()).toBe("input");
		expect(linesOf("area")).toEqual([SCRUBBING]);
		await moveTo("area", { dx: 3 });
		await moveTo("area", { dx: 1 });
		expect(told()).toEqual(["8:scrub", "6:scrub"]);
		await letGo("area", { dx: 1 });
		expect(told()).toEqual(["commit 6:scrub"]);
		expect(linesOf("area")).toEqual(["Amount"]);
	});

	it("steps from the field's label in it, unless the app prevents the press", async () => {
		const { props, act, hold, moveTo, letGo, told, focused } = await drawNumberField({
			defaultValue: 5,
			isLabel: true,
		});
		await hold("area label", { dx: 1 });
		expect(focused()).toBe("input");
		await moveTo("area label", { dx: 4 });
		await moveTo("area label", { dx: 8 });
		await letGo("area label", { dx: 8 });
		expect(told()).toEqual(["8:scrub", "12:scrub", "commit 12:scrub"]);
		props.area = { onMouseDown: (event) => event.preventDefault() };
		await act();
		await hold("area label", { dx: 1 });
		await moveTo("area label", { dx: 4 });
		expect(told()).toEqual([]);
	});

	it("steps from a number being typed, and shows what it steps to", async () => {
		const { enter, hold, moveTo, text } = await drawNumberField();
		await enter("7.0");
		await hold("area");
		await moveTo("area", { dx: 1 });
		expect(text()).toBe("8");
	});

	it("goes on far outside the area, and ends with a release there", async () => {
		const { hold, moveTo, letGo, told, value } = await drawNumberField({ defaultValue: 0 });
		await hold("area");
		await moveTo("area", { dx: 40, dy: 10 });
		expect(value()).toBe("40");
		await letGo("area", { dx: 40, dy: 10 });
		told();
		await moveTo("area");
		expect(told()).toEqual([]);
	});

	it("steps up and down with `direction` vertical, and not across", async () => {
		const { hold, moveTo, value } = await drawNumberField({
			defaultValue: 5,
			area: { direction: "vertical" },
		});
		await hold("area");
		await moveTo("area", { dx: 5 });
		expect(value()).toBe("5");
		await moveTo("area", { dx: 5, dy: 3 });
		expect(value()).toBe("2");
		await moveTo("area", { dx: 5, dy: -1 });
		expect(value()).toBe("6");
	});

	it("waits for `pixelSensitivity` cells", async () => {
		const { hold, moveTo, told } = await drawNumberField({
			defaultValue: 5,
			area: { pixelSensitivity: 3 },
		});
		await hold("area");
		await moveTo("area", { dx: 1 });
		await moveTo("area", { dx: 2 });
		expect(told()).toEqual([]);
		await moveTo("area", { dx: 3 });
		expect(told()).toEqual(["6:scrub"]);
	});

	it("steps by `step`, `largeStep` with Shift and `smallStep` with Alt, inside the bounds", async () => {
		const { hold, moveTo, value } = await drawNumberField({
			defaultValue: 0,
			step: 2,
			max: 50,
		});
		await hold("area");
		await moveTo("area", { dx: 2 });
		expect(value()).toBe("4");
		await moveTo("area", { dx: 4, held: { shift: true } });
		expect(value()).toBe("24");
		await moveTo("area", { dx: 3, held: { meta: true } });
		expect(value()).toBe("23.9");
		await moveTo("area", { dx: 40 });
		expect(value()).toBe("50");
	});

	it.each([
		{ name: "is disabled", change: { disabled: true } },
		{ name: "is read-only", change: { readOnly: true } },
		{ name: "has lost the area", change: { hasArea: false } },
	])("stops without a commit once the field $name", async ({ change }) => {
		const { props, act, hold, moveTo, letGo, told, value } = await drawNumberField({
			defaultValue: 5,
		});
		await hold("area");
		await moveTo("area", { dx: 2 });
		told();
		Object.assign(props, change);
		await act();
		await moveTo("label", { dx: 6, dy: 1 });
		await letGo("label", { dx: 6, dy: 1 });
		expect(told()).toEqual([]);
		expect(value()).toBe("7");
	});

	it("says no more that it scrubs once the area is gone", async () => {
		const { props, act, hold, linesOf } = await drawNumberField({ defaultValue: 5 });
		await hold("area");
		props.hasArea = false;
		await act();
		props.hasArea = true;
		await act();
		expect(linesOf("area")).toEqual(["Amount"]);
	});

	it.each<{ name: string; props: AppProps; button: MouseButton }>([
		{ name: "while the field is disabled", props: { disabled: true }, button: 0 },
		{ name: "while the field is read-only", props: { readOnly: true }, button: 0 },
		{ name: "with another mouse button", props: {}, button: MouseButtons.RIGHT },
		{
			name: "for an app that prevents the press",
			props: {
				area: { onMouseDown: (event) => event.preventDefault() },
			},
			button: 0,
		},
	])("doesn't start $name", async ({ props, button }) => {
		const { hold, moveTo, letGo, told, linesOf } = await drawNumberField({
			defaultValue: 5,
			...props,
		});
		await hold("area", { button });
		await moveTo("area", { dx: 5 });
		expect(linesOf("area")).toEqual(["Amount"]);
		await letGo("area", { dx: 5, button });
		expect(told()).toEqual([]);
	});
});
