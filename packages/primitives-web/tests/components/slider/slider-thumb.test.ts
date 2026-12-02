// Slider.Thumb's own state.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import SliderDisabledThumb from "./fixtures/slider-disabled-thumb.svelte";

describe("Slider.Thumb", () => {
	describe("prop: disabled", () => {
		it("renders data-disabled on a thumb disabled on its own", async () => {
			const screen = await render(SliderDisabledThumb);

			await expect.element(screen.getByTestId("thumb")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByTestId("root")).not.toHaveAttribute("data-disabled");
		});
	});
});
