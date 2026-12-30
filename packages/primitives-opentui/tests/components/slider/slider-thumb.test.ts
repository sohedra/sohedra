import { describe, expect, it } from "vitest";

import { drawSlider } from "../../kit/kit-slider.js";

describe("Slider.Thumb", () => {
	it.each([
		{ value: 0, bar: "0.........." },
		{ value: 50, bar: "=====0....." },
		{ value: 100, bar: "==========0" },
	])("is drawn in the cell of $value", async ({ value, bar: expected }) => {
		const { bar } = await drawSlider({ defaultValue: value });
		expect(bar()).toBe(expected);
	});

	it.each(["ltr", "rtl"] as const)(
		"stays inside its control when it is wider than a cell, in %s text",
		async (direction) => {
			const { props, act, boxOf } = await drawSlider({
				value: 0,
				direction,
				thumbs: [{ width: 3 }],
			});
			const [start] = boxOf("control");
			const [first, last] = direction === "ltr" ? [start, start + 8] : [start + 8, start];
			expect(boxOf("thumb 0")[0]).toBe(first);
			props.value = 100;
			await act();
			expect(boxOf("thumb 0")[0]).toBe(last);
		},
	);

	it("stays inside a vertical control when it is taller than a cell", async () => {
		const { props, act, boxOf } = await drawSlider({
			value: 100,
			orientation: "vertical",
			thumbs: [{ height: 3 }],
		});
		const [, top] = boxOf("control");
		expect(boxOf("thumb 0")[1]).toBe(top);
		props.value = 0;
		await act();
		expect(boxOf("thumb 0")[1]).toBe(top + 8);
	});

	it("is placed anew when it gets another width", async () => {
		const { props, act, boxOf } = await drawSlider({ defaultValue: 100 });
		props.thumbs = [{ width: 5 }];
		await act();
		expect(boxOf("thumb 0")[0]).toBe(boxOf("control")[0] + 6);
	});

	it("isn't shown without a value of its own", async () => {
		const { linesOf, click, told } = await drawSlider({
			defaultValue: [20, 60],
			thumbs: [{}, {}, {}],
		});
		expect(linesOf("thumb 1")).not.toBeNull();
		expect(linesOf("thumb 2")).toBeNull();
		await click("control", 9);
		expect(told()[0]).toBe("[20,90]:track-press");
	});

	it("can be disabled alone, and says so", async () => {
		const { bar, focus, focused, press, told } = await drawSlider({
			defaultValue: [20, 60],
			thumbs: [{ disabled: true }, {}],
		});
		expect(bar()).toBe("..x===1....");
		await focus("thumb 0");
		expect(focused()).toBeNull();
		await press("Right");
		expect(told()).toEqual([]);
	});
});
