// Slider.Indicator: its start and size along each axis, direction and alignment, for a value and
// a range, as keys move the thumbs.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { tabTo } from "../../kit/kit-keyboard.js";
import SliderIndicatorAxes from "./fixtures/slider-indicator-axes.svelte";

const axisCases = ["horizontal-ltr", "horizontal-rtl", "vertical-ltr"].flatMap((axis) =>
	["center", "edge"].flatMap((alignment) =>
		["single", "range"].map((valueShape) => ({ axis, alignment, valueShape })),
	),
);

describe("Slider.Indicator", () => {
	it.each(axisCases)(
		"moves the indicator with the keys on $axis $alignment $valueShape sliders",
		async ({ axis, alignment, valueShape }) => {
			const vertical = axis === "vertical-ltr";
			const direction = axis === "horizontal-rtl" ? "rtl" : "ltr";
			const range = valueShape === "range";
			const edge = alignment === "edge";
			const screen = await render(SliderIndicatorAxes, { vertical, direction, range, edge });

			const indicator = screen.getByTestId("indicator").element();
			const startSide = vertical ? "bottom" : "insetInlineStart";
			const sizeSide = vertical ? "height" : "width";
			const start = edge ? "32%" : "30%";
			const size = edge ? "36%" : "40%";
			let expectedStartSide = range ? start : "0px";
			let expectedSizeSide = range ? size : start;
			if (edge) {
				expectedStartSide = range ? "var(--start-position)" : "0px";
				expectedSizeSide = range ? "var(--relative-size)" : "var(--start-position)";
			}

			await vi.waitFor(() => {
				expect(indicator.style.visibility).toBe("");
			});
			expect(indicator.style[startSide]).toBe(expectedStartSide);
			expect(indicator.style[sizeSide]).toBe(expectedSizeSide);
			// Only edge-aligned (inset) indicators expose the positioning custom properties.
			expect(indicator.style.getPropertyValue("--start-position")).toBe(edge ? start : "");
			expect(indicator.style.getPropertyValue("--relative-size")).toBe(edge && range ? size : "");

			const input = screen.getByRole("slider").elements()[0]!;
			let incrementKey = "ArrowRight";
			if (vertical) {
				incrementKey = "ArrowUp";
			} else if (direction === "rtl") {
				incrementKey = "ArrowLeft";
			}
			tabTo(input);
			await userEvent.keyboard(`[${incrementKey}][PageUp][PageDown][End]`);
			await expect.element(input).toHaveAttribute("aria-valuenow", range ? "70" : "100");
			await userEvent.keyboard("[Home]");
			await expect.element(input).toHaveAttribute("aria-valuenow", "0");
		},
	);
});
