// A thumb's focus and blur: the events a user's handlers get, the field's focused state and
// validation as focus moves between thumbs or leaves, and focus-visible restored without events.
// WebKit's Tab skips range inputs and buttons: the kit's tabTo, a visible script focus, stands for it.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

/** A 100px wide horizontal control at the page's origin, for a mocked `getBoundingClientRect`. */
function horizontalRect(width = 100) {
	return new DOMRect(0, 0, width, 10);
}

describe("Slider.Thumb", () => {
	describe("focus and blur", () => {
		it("single thumb", async () => {
			const focusAndBlurSpy = vi.fn((event: FocusEvent) => event.target);
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [{ onfocus: focusAndBlurSpy, onblur: focusAndBlurSpy }],
			});
			await expect.element(document.body).toHaveFocus();
			const input = screen.getByRole("slider").element();
			expect(input.tagName).toBe("INPUT");
			await expect.element(input).toHaveAttribute("type", "range");

			tabTo(input);
			// We assert above that the tabbable elements of the slider are
			// input[type="range"] because TalkBack doesn't simulate keyboard events for increments
			// or decrements (proof: https://issues.chromium.org/issues/40816094). Instead, it triggers change events on those native slider inputs.
			await expect.element(input).toHaveFocus();
			expect(focusAndBlurSpy.mock.calls.length).toBe(1);
			expect(focusAndBlurSpy.mock.results[0]?.value).toBe(input);

			tabTo(null);
			await expect.element(document.body).toHaveFocus();
			expect(focusAndBlurSpy.mock.calls.length).toBe(2);
			expect(focusAndBlurSpy.mock.results.at(-1)?.value).toBe(input);
		});

		it("multiple thumbs", async () => {
			const focusSpy = vi.fn((event: FocusEvent) => event.target);
			const blurSpy = vi.fn((event: FocusEvent) => event.target);
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: [50, 70],
				thumbs: [
					{ onfocus: focusSpy, onblur: blurSpy },
					{ onfocus: focusSpy, onblur: blurSpy },
				],
			});
			await expect.element(document.body).toHaveFocus();
			const [slider1, slider2] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			expect(slider1).toHaveProperty("tagName", "INPUT");
			await expect.element(slider1).toHaveAttribute("type", "range");
			expect(slider2).toHaveProperty("tagName", "INPUT");
			await expect.element(slider2).toHaveAttribute("type", "range");

			tabTo(slider1!);
			await expect.element(slider1).toHaveFocus();
			expect(focusSpy.mock.calls.length).toBe(1);
			expect(focusSpy.mock.results.at(-1)?.value).toBe(slider1);

			tabTo(slider2!);
			expect(blurSpy.mock.calls.length).toBe(1);
			expect(blurSpy.mock.results.at(-1)?.value).toBe(slider1);
			await expect.element(slider2).toHaveFocus();
			expect(focusSpy.mock.calls.length).toBe(2);
			expect(focusSpy.mock.results.at(-1)?.value).toBe(slider2);

			tabTo(null);
			expect(blurSpy.mock.calls.length).toBe(2);
			expect(blurSpy.mock.results.at(-1)?.value).toBe(slider2);
			await expect.element(document.body).toHaveFocus();
		});

		it("does not emit extra blur and focus events when restoring focus-visible", async () => {
			const focusSpy = vi.fn((event: FocusEvent) => event.target);
			const blurSpy = vi.fn((event: FocusEvent) => event.target);

			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 40,
				thumbs: [{ onfocus: focusSpy, onblur: blurSpy }],
			});

			const sliderControl = screen.getByTestId("control").element();
			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			const slider = screen.getByRole("slider").element();

			dispatch(sliderControl, "pointerdown", {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				buttons: 1,
				clientX: 40,
				clientY: 0,
			});

			await expect.element(slider).toHaveFocus();
			expect(focusSpy).toHaveBeenCalledTimes(1);
			expect(focusSpy.mock.results[0]?.value).toBe(slider);
			expect(blurSpy).not.toHaveBeenCalled();

			dispatch(slider, "keydown", { key: "ArrowRight" });

			expect(focusSpy).toHaveBeenCalledTimes(1);
			expect(blurSpy).not.toHaveBeenCalled();
		});

		it("forwards focus and blur to the input so `currentTarget` is the input", async () => {
			const focusSpy = vi.fn();
			const blurSpy = vi.fn();
			await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				thumbs: [
					{
						onfocus: (event) => focusSpy(event.currentTarget),
						onblur: (event) => blurSpy(event.currentTarget),
					},
				],
			});

			tabTo(page.getByRole("slider").element());
			expect(focusSpy).toHaveBeenCalledTimes(1);
			expect(focusSpy.mock.calls[0]![0]).toHaveProperty("tagName", "INPUT");

			tabTo(null);
			expect(blurSpy).toHaveBeenCalledTimes(1);
			expect(blurSpy.mock.calls[0]![0]).toHaveProperty("tagName", "INPUT");
		});

		it("does not commit field validation when moving focus between range thumbs", async () => {
			const validateSpy = vi.fn(() => null);
			const screen = await render(SliderDemo, {
				track: false,
				field: { validationMode: "onBlur", validate: validateSpy },
				defaultValue: [20, 50],
				thumbs: [{ index: 0 }, { index: 1 }],
			});

			const [thumb0, thumb1] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

			tabTo(thumb0!);
			await expect.element(thumb0).toHaveFocus();

			validateSpy.mockClear();

			tabTo(thumb1!);
			await expect.element(thumb1).toHaveFocus();
			expect(validateSpy).not.toHaveBeenCalled();

			tabTo(null);
			await expect.element(thumb1).not.toHaveFocus();
			await vi.waitFor(() => {
				expect(validateSpy).toHaveBeenCalledTimes(1);
			});
		});

		it("commits field validation when focus moves from a thumb to an arbitrary Control child", async () => {
			const validateSpy = vi.fn(() => null);
			const screen = await render(SliderDemo, {
				track: false,
				field: { validationMode: "onBlur", validate: validateSpy, "data-testid": "field" },
				defaultValue: [20, 50],
				thumbs: [{ index: 0 }, { index: 1 }],
				controlButton: "Help",
				outsideButton: "Outside",
			});

			const [thumb0, thumb1] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

			tabTo(thumb0!);
			await expect.element(thumb0).toHaveFocus();
			validateSpy.mockClear();

			tabTo(thumb1!);
			await expect.element(thumb1).toHaveFocus();
			expect(validateSpy).not.toHaveBeenCalled();

			tabTo(screen.getByRole("button", { name: "Help" }).element());
			await expect.element(screen.getByRole("button", { name: "Help" })).toHaveFocus();
			await vi.waitFor(() => {
				expect(validateSpy).toHaveBeenCalledTimes(1);
			});
			await expect.element(screen.getByTestId("field")).toHaveAttribute("data-touched");
			await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-focused");

			tabTo(screen.getByRole("button", { name: "Outside" }).element());
			await expect.element(screen.getByRole("button", { name: "Outside" })).toHaveFocus();
			expect(validateSpy).toHaveBeenCalledTimes(1);
		});
	});
});
