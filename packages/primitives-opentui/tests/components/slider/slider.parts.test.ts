import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawEntry } from "../../kit/kit-entry.js";
import { drawSlider } from "../../kit/kit-slider.js";
import SliderStates from "./fixtures/slider-states.svelte";

const PARTS = ["Root", "Label", "Value", "Control", "Track", "Indicator", "Thumb"];

/** The slider, with the state each part was given last in `states`. */
async function draw(root: ComponentProps<typeof SliderStates>["root"] = {}) {
	const states: Record<string, object> = {};
	return { ...(await drawEntry(SliderStates, { told: states, root })), states };
}

describe("Slider's parts", () => {
	it("are told the values, the range and what the slider is", async () => {
		const { states, props, act } = await draw({
			defaultValue: [20, 60],
			min: 10,
			max: 90,
			step: 5,
			minStepsBetweenValues: 1,
		});
		const root = { values: [20, 60], min: 10, max: 90, step: 5, minStepsBetweenValues: 1 };
		for (const part of PARTS) {
			expect(states[part]).toMatchObject({
				...root,
				orientation: "horizontal",
				disabled: false,
				dragging: false,
				activeThumbIndex: -1,
			});
		}
		props.root = { orientation: "vertical", disabled: true };
		await act();
		for (const part of PARTS) {
			expect(states[part]).toMatchObject({ orientation: "vertical", disabled: true });
		}
	});

	it("are told which thumb is active, and that it is dragged", async () => {
		const { states, focus, hold, moveTo, letGo } = await draw({ defaultValue: [20, 60] });
		await focus("thumb 1");
		expect(states.Control).toMatchObject({ activeThumbIndex: 1, dragging: false });
		await hold("control", { dx: 2 });
		await moveTo("control", { dx: 3 });
		expect(states.Thumb).toMatchObject({ activeThumbIndex: 0, dragging: true });
		await letGo("control", { dx: 3 });
		expect(states.Root).toMatchObject({ activeThumbIndex: -1, dragging: false });
	});
});

describe("Slider.Indicator", () => {
	it.each([
		{ name: "from the start to the value", props: { defaultValue: 50 }, cells: 6 },
		{ name: "nothing at the start", props: { defaultValue: 0 }, cells: 0 },
		{
			name: "from the first value of a range to its last",
			props: { defaultValue: [30, 50, 80], thumbs: [{}, {}, {}] },
			cells: 6,
		},
		{
			name: "nothing between equal values",
			props: { defaultValue: [50, 50], thumbs: [{}, {}] },
			cells: 0,
		},
	])("fills $name", async ({ props, cells }) => {
		const { filled } = await drawSlider(props);
		expect(filled()).toBe(cells);
	});
});

describe("Slider.Value", () => {
	it("shows each value in the slider's format and locale, and follows a new one", async () => {
		const { props, act, shown } = await drawSlider({
			defaultValue: [0.2, 0.655],
			max: 1,
			step: 0.001,
			thumbs: [{}, {}],
			locale: "de-DE",
			format: { style: "percent", minimumFractionDigits: 1 },
		});
		expect(shown()).toBe("20,0\u00a0% – 65,5\u00a0%");
		props.format = { style: "currency", currency: "EUR" };
		await act();
		expect(shown()).toBe("0,20\u00a0€ – 0,66\u00a0€");
		props.locale = "en-US";
		await act();
		expect(shown()).toBe("€0.20 – €0.66");
	});

	it("gives its children the texts and the numbers", async () => {
		const { linesOf } = await draw({ defaultValue: [1000, 2000], max: 5000 });
		expect(linesOf("shown")).toEqual(["1,000 to 2,000, a sum of 3000"]);
	});
});

describe("Slider.Label", () => {
	it("leaves a press on a button in it to that button", async () => {
		const { click, told, focused } = await draw({ defaultValue: 20 });
		await click("help", 0);
		expect(told()).toEqual(["help"]);
		expect(focused()).toBe("help");
		await click("own label", 0);
		expect(focused()).toBe("thumb 0");
	});
});
