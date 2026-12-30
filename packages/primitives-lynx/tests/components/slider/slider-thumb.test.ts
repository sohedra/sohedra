import { describe, expect, it } from "vitest";

import { byId, drawPhone, isShown } from "../../kit/kit-slider.js";

/** Where the element with `id` sits, by the styles `names`. */
const place = (id: string, ...names: string[]) => names.map((name) => byId(id).style(name));

describe("Where a slider's thumbs and indicator are", () => {
	it("is on their value, and between the first and the last thumb", async () => {
		await drawPhone({ value: [20, 60] });
		const centered = ["60%", "50%", "translate(-50%, -50%)"];
		expect(place("thumb-1", "left", "top", "transform")).toEqual(centered);
		expect(place("indicator", "left", "width")).toEqual(["20%", "40%"]);
	});

	it("is from the start for one thumb, and follows the value and the range", async () => {
		const { rerender } = await drawPhone({ value: 30 });
		expect(place("indicator", "left", "width")).toEqual(["0%", "30%"]);
		await rerender({ value: 45, min: 40, max: 60 });
		expect(place("thumb-0", "left")).toEqual(["25%"]);
		expect(place("indicator", "left", "width")).toEqual(["0%", "25%"]);
	});

	it("is inside the control at both ends with `edge`", async () => {
		const { rerender } = await drawPhone({ value: 100, thumbAlignment: "edge" });
		expect(place("thumb-0", "left", "transform")).toEqual(["100%", "translate(-100%, -50%)"]);
		await rerender({ value: 0 });
		expect(place("thumb-0", "left", "transform")).toEqual(["0%", "translate(0%, -50%)"]);
	});

	it("goes up from the bottom when it is vertical", async () => {
		await drawPhone({ value: 30, orientation: "vertical" });
		const above = ["30%", "50%", "translate(-50%, 50%)"];
		expect(place("thumb-0", "bottom", "left", "transform")).toEqual(above);
		expect(place("indicator", "bottom", "height")).toEqual(["0%", "30%"]);
	});

	it("goes from the right in right-to-left text", async () => {
		await drawPhone({ value: 30, direction: "rtl" });
		expect(place("thumb-0", "right", "transform")).toEqual(["30%", "translate(50%, -50%)"]);
		expect(place("indicator", "right", "width")).toEqual(["0%", "30%"]);
	});

	it("is nowhere for a thumb without a value", async () => {
		await drawPhone({ value: [20, 40], thumbs: 3 });
		expect(isShown("thumb-1")).toBe(true);
		expect(isShown("thumb-2")).toBe(false);
	});

	it("goes by the thumb's own index where it has one", async () => {
		await drawPhone({ value: [20, 60], thumbsOwn: [{ index: 1 }, { index: 0 }] });
		expect([place("thumb-0", "left"), place("thumb-1", "left")]).toEqual([["60%"], ["20%"]]);
	});
});

describe("A slider's thumb for a screen reader", () => {
	const told = (id: string) => ({
		name: byId(id).attribute("accessibility-label"),
		value: byId(id).attribute("accessibility-value"),
		traits: byId(id).attribute("accessibility-traits"),
	});

	it("says its value as the slider shows it, and that it can be adjusted", async () => {
		const { rerender } = await drawPhone({ value: 0.25, max: 1, format: { style: "percent" } });
		expect(told("thumb-0")).toEqual({ name: undefined, value: "25%", traits: "adjustable" });
		expect(byId("shown").attribute("accessibility-element")).toBe(false);
		await rerender({ value: 0.5, disabled: true });
		expect(told("thumb-0")).toMatchObject({ value: "50%", traits: "adjustable,disabled" });
	});

	it("says its name and its value in the app's words", async () => {
		await drawPhone({
			value: [0, 1],
			max: 1,
			format: { style: "percent" },
			thumb: {
				getAriaLabel: (index) => (index === 0 ? "Least" : "Most"),
				getAriaValueText: (text, value, index) => `${text} of ${value}, thumb ${index}`,
			},
		});
		expect(told("thumb-1")).toMatchObject({ name: "Most", value: "100% of 1, thumb 1" });
	});
});
