// What the package entry and the slider entry export for Slider.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/slider/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Slider parts from the library and the slider entry", () => {
		expect(library.Slider).toBe(entry.Slider);
		expect(Object.keys(entry).sort()).toEqual([
			"Slider",
			"SliderControlDataAttributes",
			"SliderIndicatorDataAttributes",
			"SliderRootDataAttributes",
			"SliderThumbDataAttributes",
			"SliderTrackDataAttributes",
			"SliderValueDataAttributes",
		]);
		expect(Object.keys(entry.Slider).sort()).toEqual([
			"Control",
			"Indicator",
			"Label",
			"Root",
			"Thumb",
			"Track",
			"Value",
		]);
	});
});
