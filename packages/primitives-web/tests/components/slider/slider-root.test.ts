// Slider.Root: its ARIA, the range props (min, max, step), orientation,
// disabled, and a warning when max isn't above min.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { tabTo } from "../../kit/kit-keyboard.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

// Desktop WebKit's `Touch` constructor throws, and its synthetic pointer events don't reach the
// drag the way a press does: the touch and drag cases run in Chromium.
const isWebKit = userAgent.engine.webkit;

// Dispatched pointer events have no pointer the browser could capture.
beforeEach(() => {
	const spies = [
		vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {}),
		vi.spyOn(Element.prototype, "hasPointerCapture").mockReturnValue(false),
		vi.spyOn(Element.prototype, "releasePointerCapture").mockImplementation(() => {}),
	];
	return () => spies.forEach((spy) => spy.mockRestore());
});

/** A 100px wide horizontal control at the page's origin, for a mocked `getBoundingClientRect`. */
function horizontalRect(width = 100) {
	return new DOMRect(0, 0, width, 10);
}

/** Mocks `element`'s box with `rect`. */
function mockRect(element: Element, rect: () => DOMRect = horizontalRect) {
	vi.spyOn(element, "getBoundingClientRect").mockImplementation(rect);
}

/** A touch event's `changedTouches`, each on the body. */
function touchList(points: Array<Pick<Touch, "identifier" | "clientX" | "clientY">>) {
	return { changedTouches: points.map((point) => new Touch({ target: document.body, ...point })) };
}

describe("Slider.Root", () => {
	it("warns when max is not greater than min", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		await render(SliderDemo, { defaultValue: 10, min: 10, max: 10 });
		expect(warn).toHaveBeenCalledWith(
			expect.stringContaining("Sohedra: Slider `max` must be greater than `min`."),
		);
		warn.mockRestore();
	});

	describe("ARIA attributes", () => {
		it("has the correct aria attributes", async () => {
			const screen = await render(SliderDemo, {
				defaultValue: 30,
				"aria-labelledby": "labelId",
				"data-testid": "root",
				withValue: true,
			});

			const root = screen.getByTestId("root").element();
			const slider = screen.getByRole("slider").element();

			expect(slider.tagName).toBe("INPUT");

			await expect.element(root).toHaveAttribute("aria-labelledby", "labelId");

			await expect.element(slider).toHaveAttribute("aria-valuenow", "30");
			await expect.element(slider).toHaveAttribute("aria-orientation", "horizontal");
			await expect.element(slider).toHaveAttribute("aria-labelledby", "labelId");
			await expect.element(slider).toHaveAttribute("step", "1");
		});

		it("should update aria-valuenow", async () => {
			const screen = await render(SliderDemo, { defaultValue: 50 });
			const slider = screen.getByRole("slider").element();

			slider.focus();

			await settle();

			changeValue(slider, "51");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "51");

			dispatch(slider, "keydown", { key: "ArrowRight" });
			await expect.element(slider).toHaveAttribute("aria-valuenow", "52");
		});

		it("should set default aria-valuetext on range slider thumbs", async () => {
			const screen = await render(SliderDemo, { thumbs: 2, defaultValue: [44, 50] });

			const [thumb1, thumb2] = screen.getByTestId("thumb").elements();

			await expect
				.element(thumb1!.querySelector("input"))
				.toHaveAttribute("aria-valuetext", "44 start range");
			await expect
				.element(thumb2!.querySelector("input"))
				.toHaveAttribute("aria-valuetext", "50 end range");
		});
	});

	describe("prop: disabled", () => {
		it("should render data-disabled on all subcomponents", async () => {
			const screen = await render(SliderDemo, {
				defaultValue: 30,
				disabled: true,
				"data-testid": "root",
				withValue: true,
			});

			const root = screen.getByTestId("root").element();
			const value = screen.getByTestId("value").element();
			const control = screen.getByTestId("control").element();
			const track = screen.getByTestId("track").element();
			const indicator = screen.getByTestId("indicator").element();
			const thumb = screen.getByTestId("thumb").element();

			for (const subcomponent of [root, value, control, track, indicator, thumb]) {
				await expect.element(subcomponent).toHaveAttribute("data-disabled", "");
			}
		});

		it.skipIf(isWebKit)("should not respond to drag events after becoming disabled", async () => {
			const screen = await render(SliderDemo, { defaultValue: 0 });

			const sliderControl = screen.getByTestId("control").element();

			mockRect(sliderControl);
			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 21, clientY: 0 }]),
			);

			const thumb = screen.getByRole("slider").element();

			await expect.element(thumb).toHaveAttribute("aria-valuenow", "21");
			await expect.element(thumb).toHaveFocus();

			await screen.rerender({ disabled: true });
			await expect.element(thumb).not.toHaveFocus();

			dispatch(sliderControl, "touchmove", touchList([{ identifier: 1, clientX: 30, clientY: 0 }]));

			await expect.element(thumb).toHaveAttribute("aria-valuenow", "21");
		});

		it.skipIf(isWebKit)("should not respond to drag events if disabled", async () => {
			const screen = await render(SliderDemo, { defaultValue: 21, disabled: true });

			const thumb = screen.getByRole("slider").element();
			const sliderControl = screen.getByTestId("control").element();

			mockRect(sliderControl);

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 21, clientY: 0 }]),
			);

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 30, clientY: 0 }]));

			dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 30, clientY: 0 }]));

			await expect.element(thumb).toHaveAttribute("aria-valuenow", "21");
		});

		const rangeWithDisabledThumb = [
			{ index: 0, "data-testid": "thumb-0" },
			{ index: 1, disabled: true, "data-testid": "thumb-1" },
		];

		it("does not drag a thumb disabled via the `disabled` prop", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: [20, 80],
				onValueChange: handleValueChange,
				thumbs: rangeWithDisabledThumb,
			});

			const control = screen.getByTestId("control").element();
			mockRect(control);

			const disabledInput = screen.getByTestId("thumb-1").element().querySelector("input")!;
			await expect.element(disabledInput).toBeDisabled();

			dispatch(screen.getByTestId("thumb-1").element(), "pointerdown", { buttons: 1, clientX: 80 });
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 40 });
			dispatch(document.body, "pointerup", { buttons: 1, clientX: 40 });

			expect(handleValueChange).not.toHaveBeenCalled();
			await expect.element(disabledInput).toHaveAttribute("aria-valuenow", "80");
		});

		it.skipIf(isWebKit)("does not drag a disabled thumb with touch events", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: [20, 80],
				onValueChange: handleValueChange,
				thumbs: rangeWithDisabledThumb,
			});

			const control = screen.getByTestId("control").element();
			mockRect(control);

			const [enabledInput, disabledInput] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			await expect.element(disabledInput).toBeDisabled();

			dispatch(
				screen.getByTestId("thumb-1").element(),
				"touchstart",
				touchList([{ identifier: 1, clientX: 80, clientY: 0 }]),
			);
			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 40, clientY: 0 }]));
			dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 40, clientY: 0 }]));

			expect(handleValueChange).not.toHaveBeenCalled();
			await expect.element(enabledInput).toHaveAttribute("aria-valuenow", "20");
			await expect.element(disabledInput).toHaveAttribute("aria-valuenow", "80");
		});

		it("does not change a single disabled thumb when pressing the track", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 20,
				onValueChange: handleValueChange,
				thumbs: [{ disabled: true }],
			});

			const control = screen.getByTestId("control").element();
			mockRect(control);

			const input = screen.getByRole("slider").element();
			await expect.element(input).toBeDisabled();

			dispatch(control, "pointerdown", { buttons: 1, clientX: 80 });
			dispatch(control, "pointerup", { buttons: 1, clientX: 80 });

			expect(handleValueChange).not.toHaveBeenCalled();
			await expect.element(input).toHaveAttribute("aria-valuenow", "20");
		});

		// Requires layout: track-press picks the closest thumb from measurements.
		it("does not select a disabled thumb when pressing the track", async () => {
			const screen = await render(SliderDemo, {
				defaultValue: [20, 80],
				thumbCollisionBehavior: "none",
				style: "width: 1000px",
				thumbs: rangeWithDisabledThumb,
			});

			const control = screen.getByTestId("control").element();
			mockRect(control, () => horizontalRect(1000));

			const [, disabledInput] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];
			await expect.element(disabledInput).toBeDisabled();

			// Press the track closest to the disabled thumb (rendered around 800px).
			dispatch(control, "pointerdown", { buttons: 1, clientX: 950 });
			dispatch(control, "pointerup", { buttons: 1, clientX: 950 });

			// The enabled thumb is selected instead, so the disabled thumb stays put.
			await expect.element(disabledInput).toHaveAttribute("aria-valuenow", "80");
		});
	});

	describe("prop: orientation", () => {
		it("sets the `aria-orientation` attribute", async () => {
			const screen = await render(SliderDemo, { orientation: "vertical" });

			const sliderRoot = screen.getByRole("slider").element();
			await expect.element(sliderRoot).toHaveAttribute("aria-orientation", "vertical");
		});

		it("sets the data-orientation attribute", async () => {
			const screen = await render(SliderDemo, { withValue: true });

			const sliderRoot = screen.getByRole("group").element();
			await expect.element(sliderRoot).toHaveAttribute("data-orientation", "horizontal");
			const sliderControl = screen.getByTestId("control").element();
			await expect.element(sliderControl).toHaveAttribute("data-orientation", "horizontal");
			const sliderOutput = screen.getByTestId("value").element();
			await expect.element(sliderOutput).toHaveAttribute("data-orientation", "horizontal");
		});

		it.skipIf(!/WebKit/.test(window.navigator.userAgent))(
			"does not set the orientation via appearance for WebKit browsers",
			async () => {
				const screen = await render(SliderDemo, { orientation: "vertical" });

				const slider = screen.getByRole("slider").element();

				expect(slider).toHaveProperty("tagName", "INPUT");
				expect(slider).toHaveProperty("type", "range");
				// Only relevant to implementations using `input[type="range"]` with implicit
				// `[role="slider"]`. Not set by default because it changes horizontal keyboard navigation
				// in WebKit: https://issues.chromium.org/issues/40739626
				expect(getComputedStyle(slider).webkitAppearance).not.toBe("slider-vertical");
			},
		);

		it.skipIf(isWebKit)("should report the right position", async () => {
			const handleValueChange = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				orientation: "vertical",
				defaultValue: 20,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl, () => new DOMRect(0, 0, 10, 100));

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 0, clientY: 20 }]),
			);
			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 0, clientY: 22 }]));

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[0]![0]).toBe(80);
			expect(handleValueChange.mock.calls[1]![0]).toBe(78);
		});
	});

	describe("prop: step", () => {
		it("supports non-integer values", async () => {
			const screen = await render(SliderDemo, {
				value: 51.1,
				min: -100,
				max: 100,
				step: 0.00000001,
			});
			await render(SliderDemo, {
				value: 0.00000005,
				min: -100,
				max: 100,
				step: 0.00000001,
			});
			await render(SliderDemo, {
				value: 1e-7,
				min: -100,
				max: 100,
				step: 0.00000001,
			});
			const [slider1, slider2, slider3] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
				HTMLElement,
			];

			await expect.element(slider1).toHaveAttribute("aria-valuenow", "51.1");
			await expect.element(slider2).toHaveAttribute("aria-valuenow", "5e-8");
			await expect.element(slider3).toHaveAttribute("aria-valuenow", "1e-7");
		});

		it.skipIf(isWebKit)("should round value to step precision", async () => {
			const screen = await render(SliderDemo, { defaultValue: 0.2, min: 0, max: 1, step: 0.1 });

			const slider = screen.getByRole("slider").element();

			slider.focus();

			await settle();

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			slider.focus();

			await settle();

			await expect.element(slider).toHaveAttribute("aria-valuenow", "0.2");

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
			);

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 80, clientY: 0 }]));
			await expect.element(slider).toHaveAttribute("aria-valuenow", "0.8");

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 40, clientY: 0 }]));
			await expect.element(slider).toHaveAttribute("aria-valuenow", "0.4");
		});

		it.skipIf(isWebKit)(
			"should not fail to round value to step precision when step is very small",
			async () => {
				const screen = await render(SliderDemo, {
					withValue: true,
					defaultValue: 0.00000002,
					min: 0,
					max: 0.0000001,
					step: 0.00000001,
				});

				const slider = screen.getByRole("slider").element();

				slider.focus();

				await settle();

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				slider.focus();

				await settle();

				await expect.element(slider).toHaveAttribute("aria-valuenow", "2e-8");

				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
				);

				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 80, clientY: 0 }]),
				);
				await expect.element(slider).toHaveAttribute("aria-valuenow", "8e-8");
			},
		);

		it.skipIf(isWebKit)(
			"should not fail to round value to step precision when step is very small and negative",
			async () => {
				const screen = await render(SliderDemo, {
					withValue: true,
					defaultValue: -0.00000002,
					min: -0.0000001,
					max: 0,
					step: 0.00000001,
				});

				const slider = screen.getByRole("slider").element();

				slider.focus();

				await settle();

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				slider.focus();

				await settle();

				await expect.element(slider).toHaveAttribute("aria-valuenow", "-2e-8");

				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 80, clientY: 0 }]),
				);

				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
				);
				await expect.element(slider).toHaveAttribute("aria-valuenow", "-8e-8");
			},
		);
	});

	describe("prop: max", () => {
		it("sets the max attribute on the input", async () => {
			const screen = await render(SliderDemo, { defaultValue: 150, step: 100, max: 750 });
			await expect.element(screen.getByRole("slider")).toHaveAttribute("max", "750");
		});

		it("should not go more than the max", async () => {
			const screen = await render(SliderDemo, { defaultValue: 100, step: 100, max: 200 });

			const slider = screen.getByRole("slider").element();

			tabTo(slider);

			await userEvent.keyboard("[ArrowRight]");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "200");
			await userEvent.keyboard("[ArrowRight]");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "200");
		});

		it.skipIf(isWebKit)("should reach right edge value", async () => {
			const screen = await render(SliderDemo, { defaultValue: 90, min: 6, max: 108, step: 10 });

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();

			await expect.element(slider).toHaveAttribute("aria-valuenow", "90");

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
			);

			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: 100, clientY: 0 }]),
			);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "106");

			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
			);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "106");

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 50, clientY: 0 }]));
			await expect.element(slider).toHaveAttribute("aria-valuenow", "56");

			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: -100, clientY: 0 }]),
			);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "6");
		});
	});

	describe("prop: min", () => {
		it("sets the min attribute on the input", async () => {
			const screen = await render(SliderDemo, { defaultValue: 150, step: 100, min: 150, max: 200 });
			await expect.element(screen.getByRole("slider")).toHaveAttribute("min", "150");
		});

		it("should use min as the step origin", async () => {
			const screen = await render(SliderDemo, { defaultValue: 150, step: 100, max: 750, min: 150 });

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();

			await expect.element(slider).toHaveAttribute("aria-valuenow", "150");
		});

		it("should not go less than the min", async () => {
			const screen = await render(SliderDemo, { defaultValue: 1, step: 1, min: 0 });
			const slider = screen.getByRole("slider").element();

			tabTo(slider);

			await userEvent.keyboard("[ArrowLeft]");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "0");
			await userEvent.keyboard("[ArrowLeft]");
			await expect.element(slider).toHaveAttribute("aria-valuenow", "0");
		});

		it("clamps range values that fall outside the min and max bounds", async () => {
			const screen = await render(SliderDemo, {
				thumbs: 2,
				defaultValue: [19, 41],
				min: 20,
				max: 40,
			});

			const thumbs = screen.getByRole("slider").elements();

			expect(thumbs.map((thumb) => thumb.getAttribute("aria-valuenow"))).toEqual(["20", "40"]);
		});
	});
});
