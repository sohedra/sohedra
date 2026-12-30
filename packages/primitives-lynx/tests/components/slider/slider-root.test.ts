import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import { classesOf, drawPhone, shown, swipe, value } from "../../kit/kit-slider.js";
import SliderOrphan from "./fixtures/slider-orphan.svelte";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("A slider's value", () => {
	it.each([
		{ what: "its least one", props: { min: 5 }, first: "5" },
		{ what: "the app's default", props: { defaultValue: 30 }, first: "30" },
	])("is $what at first, which the app's binding takes", async ({ props, first }) => {
		await drawPhone(props);
		expect(shown()).toBe(first);
		expect(value()).toBe(first);
	});

	it("follows the app, and is told of where the app doesn't store it", async () => {
		const { log, rerender } = await drawPhone({ value: 20, isRefused: true });
		await swipe([50]);
		expect(shown()).toBe("20");
		expect(log[0]).toBe("50 track-press 0");
		await rerender({ value: 70 });
		expect(shown()).toBe("70");
	});

	it("is shown in the range and in order, whatever the app gives", async () => {
		await drawPhone({ value: [140, -20, 50] });
		expect(shown()).toBe("0 – 50 – 100");
		expect(value()).toBe("[140,-20,50]");
	});

	it("is shown in its format, or in the app's own words", async () => {
		const { rerender } = await drawPhone({
			value: [0.2, 0.5],
			max: 1,
			format: { style: "percent" },
		});
		expect(shown()).toBe("20% – 50%");
		await rerender({ hasOwnValue: true });
		expect(shown().trim()).toBe("20% to 50% (2)");
	});
});

describe("A slider's parts", () => {
	const PARTS = ["root", "title", "shown", "control", "track", "indicator", "thumb-0"];
	const having = (name: string) => PARTS.filter((id) => classesOf(id).includes(name));

	it("say which way it goes, and whether it is disabled", async () => {
		const { rerender } = await drawPhone({ disabled: true });
		expect(having("ui-orientation-horizontal")).toEqual(PARTS);
		expect(having("ui-disabled")).toEqual(PARTS);
		await rerender({ disabled: false, orientation: "vertical" });
		expect(having("ui-orientation-vertical")).toEqual(PARTS);
		expect(having("ui-disabled")).toEqual([]);
	});
});

describe("Slider's errors and warnings", () => {
	it.each(["Label", "Value", "Control", "Track", "Indicator", "Thumb"] as const)(
		"name the root that Slider.%s needs",
		async (part) => {
			await expect(render(SliderOrphan, { props: { part } })).rejects.toThrow(
				`<Slider.${part}> must be placed within <Slider.Root>`,
			);
		},
	);

	it("tell of a range that is none", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		await drawPhone({ min: 10, max: 10 });
		expect(warned.mock.calls.join()).toContain("Slider `max` must be greater than `min`.");
	});
});
