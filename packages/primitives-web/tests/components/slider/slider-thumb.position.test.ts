// Edge-aligned thumbs place the indicator: its ends follow the first and the last thumb, also when
// a range drops a thumb and another one becomes first or last.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { nextFrame } from "../../kit/kit-frames.js";
import SliderEdgeRange from "./fixtures/slider-edge-range.svelte";

/** `element`'s left and right edges and center, from the control's left edge. */
function span(element: Element, control: Element) {
	const rect = element.getBoundingClientRect();
	const left = control.getBoundingClientRect().left;
	return {
		start: rect.left - left,
		end: rect.right - left,
		center: rect.left + rect.width / 2 - left,
	};
}

describe("Slider.Thumb", () => {
	describe("with thumbAlignment edge", () => {
		it.each([
			{ name: "the same width", width: 200 },
			{ name: "a new width", width: 600 },
		])(
			"moves the indicator's end to a thumb that becomes the last one, at $name",
			async ({ width }) => {
				const screen = await render(SliderEdgeRange, { value: [20, 50, 80] });
				const control = screen.getByTestId("control").element();
				const indicator = screen.getByTestId("indicator").element();
				await vi.waitFor(() => {
					const thumb = screen.getByTestId("thumb-2").element();
					expect(span(indicator, control).end).toBeCloseTo(span(thumb, control).center);
				});
				// The resize observers' first callbacks have run, so only the update can move it.
				await nextFrame();
				await nextFrame();

				await screen.rerender({ value: [20, 50], width });

				await expect.element(screen.getByTestId("thumb-2")).not.toBeInTheDocument();
				const thumb = screen.getByTestId("thumb-1").element();
				await vi.waitFor(() => {
					expect(span(indicator, control).end).toBeCloseTo(span(thumb, control).center);
				});
			},
		);

		it("moves the indicator's start to a thumb that becomes the first one", async () => {
			const screen = await render(SliderEdgeRange, { value: [20, 50, 80], keyByValue: true });
			const control = screen.getByTestId("control").element();
			const indicator = screen.getByTestId("indicator").element();
			await vi.waitFor(() => {
				const thumb = screen.getByTestId("thumb-20").element();
				expect(span(indicator, control).start).toBeCloseTo(span(thumb, control).center);
			});
			await nextFrame();
			await nextFrame();

			await screen.rerender({ value: [50, 80], keyByValue: true });

			await expect.element(screen.getByTestId("thumb-20")).not.toBeInTheDocument();
			const thumb = screen.getByTestId("thumb-50").element();
			await vi.waitFor(() => {
				expect(span(indicator, control).start).toBeCloseTo(span(thumb, control).center);
			});
		});
	});
});
