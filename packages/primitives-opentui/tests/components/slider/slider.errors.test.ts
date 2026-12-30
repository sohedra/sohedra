import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import type { Component } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Slider } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawSlider } from "../../kit/kit-slider.js";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("Slider", () => {
	it.each(["Label", "Value", "Control", "Track", "Indicator", "Thumb"] as const)(
		"throws for a %s outside a Root",
		async (name) => {
			// Boundary: a part takes no `log`, which `drawScreen` gives an app.
			const part = Slider[name] as unknown as Component<{ log?: string[] }>;
			await expect(drawScreen(part, {})).rejects.toThrow(
				`Sohedra: <Slider.${name}> must be placed within <Slider.Root>.`,
			);
		},
	);

	it("tells of a `max` that isn't above `min`, and shows no thumb then", async () => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		const { linesOf } = await drawSlider({ defaultValue: 5, min: 5, max: 5 });
		expect(warned).toHaveBeenCalledWith(
			expect.stringContaining("Slider `max` must be greater than `min`."),
		);
		expect(linesOf("thumb 0")).toBeNull();
	});

	it("tells of a `defaultValue` that changes, which does nothing", async () => {
		const told = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, shown } = await drawSlider({ defaultValue: 5 });
		props.defaultValue = 6;
		await act();
		expect(told).toHaveBeenCalledWith(expect.stringContaining("default value state"));
		expect(shown()).toBe("5");
	});
});
