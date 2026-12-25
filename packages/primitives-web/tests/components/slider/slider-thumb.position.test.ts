// Where the thumbs and the indicator sit: positions as the value changes by drag or from outside,
// the collision behaviours, edge-aligned insets once the slider shows, and an indicator that follows
// the thumb that becomes first or last.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import SliderControlled from "./fixtures/slider-controlled.svelte";
import SliderDemo from "./fixtures/slider-demo.svelte";
import SliderEdgeRange from "./fixtures/slider-edge-range.svelte";
import SliderHiddenInset from "./fixtures/slider-hidden-inset.svelte";

// Desktop WebKit's `Touch` constructor throws, and its synthetic pointer events don't reach the
// drag the way a press does: the touch and drag cases run in Chromium.
const isWebKit = userAgent.engine.webkit;

/** A 100px wide horizontal control at the page's origin, for a mocked `getBoundingClientRect`. */
function horizontalRect(width = 100) {
	return new DOMRect(0, 0, width, 10);
}

/** A touch event's `changedTouches`, each on the body. */
function touchList(points: Array<Pick<Touch, "identifier" | "clientX" | "clientY">>) {
	return { changedTouches: points.map((point) => new Touch({ target: document.body, ...point })) };
}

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
	it.each(["horizontal", "vertical"] as const)(
		"covers the thumb with its %s input",
		async (orientation) => {
			const screen = await render(SliderDemo, {
				orientation,
				defaultValue: 30,
				thumbs: [{ "data-testid": "thumb", style: "width: 20px; height: 20px" }],
			});

			const thumb = screen.getByTestId("thumb").element();
			const input = thumb.querySelector("input")!;
			expect(input.getBoundingClientRect().toJSON()).toEqual(
				thumb.getBoundingClientRect().toJSON(),
			);
		},
	);

	describe("prop: thumbAlignment", () => {
		it("recomputes inset positions when the slider becomes visible", async () => {
			const screen = await render(SliderHiddenInset, { defaultValue: 30 });

			const thumb = screen.getByTestId("thumb").element();
			const indicator = screen.getByTestId("indicator").element();
			// Read the thumb and indicator together so each poll checks one consistent snapshot.
			const getInsetStyles = () => ({
				thumbVisibility: thumb.style.visibility,
				thumbPosition: thumb.style.getPropertyValue("--position"),
				indicatorVisibility: indicator.style.visibility,
				indicatorStartPosition: indicator.style.getPropertyValue("--start-position"),
			});

			await vi.waitFor(() => {
				expect(getInsetStyles()).toEqual({
					thumbVisibility: "hidden",
					thumbPosition: "0%",
					indicatorVisibility: "hidden",
					indicatorStartPosition: "0%",
				});
			});

			await userEvent.click(screen.getByRole("button", { name: "show" }).element());

			await vi.waitFor(() => {
				expect(getInsetStyles()).toEqual({
					thumbVisibility: "",
					thumbPosition: "32%",
					indicatorVisibility: "",
					indicatorStartPosition: "32%",
				});
			});
		});

		it("recomputes range inset positions when the slider becomes visible", async () => {
			const screen = await render(SliderHiddenInset, { defaultValue: [30, 70] });

			const startThumb = screen.getByTestId("start-thumb").element();
			const endThumb = screen.getByTestId("end-thumb").element();
			const indicator = screen.getByTestId("indicator").element();
			// Read the thumbs and indicator together so each poll checks one consistent snapshot.
			const getInsetStyles = () => ({
				startThumbVisibility: startThumb.style.visibility,
				startThumbPosition: startThumb.style.getPropertyValue("--position"),
				endThumbVisibility: endThumb.style.visibility,
				endThumbPosition: endThumb.style.getPropertyValue("--position"),
				indicatorVisibility: indicator.style.visibility,
				indicatorStartPosition: indicator.style.getPropertyValue("--start-position"),
				indicatorRelativeSize: indicator.style.getPropertyValue("--relative-size"),
			});

			await vi.waitFor(() => {
				expect(getInsetStyles()).toEqual({
					startThumbVisibility: "hidden",
					startThumbPosition: "0%",
					endThumbVisibility: "hidden",
					endThumbPosition: "0%",
					indicatorVisibility: "hidden",
					indicatorStartPosition: "0%",
					indicatorRelativeSize: "0%",
				});
			});

			await userEvent.click(screen.getByRole("button", { name: "show" }).element());

			await vi.waitFor(() => {
				expect(getInsetStyles()).toEqual({
					startThumbVisibility: "",
					startThumbPosition: "32%",
					endThumbVisibility: "",
					endThumbPosition: "68%",
					indicatorVisibility: "",
					indicatorStartPosition: "32%",
					indicatorRelativeSize: "36%",
				});
			});
		});
	});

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

	describe.skipIf(isWebKit || typeof Touch === "undefined")("positioning styles", () => {
		describe("positions the thumb when dragged", () => {
			it("single thumb", async () => {
				const screen = await render(SliderDemo, {
					style: "width: 1000px",
					track: true,
					thumbs: [{ "data-testid": "thumb" }],
				});

				const sliderControl = screen.getByTestId("control").element();

				const thumbStyles = getComputedStyle(screen.getByTestId("thumb").element());

				vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
					horizontalRect(1000),
				);

				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 199, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 199, clientY: 0 }]),
				);

				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 199, clientY: 0 }]),
				);

				expect(thumbStyles.getPropertyValue("left")).toBe("200px");
				dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));
				expect(thumbStyles.getPropertyValue("left")).toBe("200px");
			});

			it("multiple thumbs", async () => {
				const screen = await render(SliderDemo, {
					defaultValue: [20, 40],
					style: "width: 1000px",
					track: true,
					thumbs: [{ "data-testid": "thumb" }, { "data-testid": "thumb" }],
				});

				const sliderControl = screen.getByTestId("control").element();

				const computedStyles = {
					thumb1: getComputedStyle(screen.getByTestId("thumb").elements()[0]!),
					thumb2: getComputedStyle(screen.getByTestId("thumb").elements()[1]!),
				};

				vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
					horizontalRect(1000),
				);

				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 400, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 699, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 699, clientY: 0 }]),
				);

				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 699, clientY: 0 }]),
				);

				expect(computedStyles.thumb2.getPropertyValue("left")).toBe("700px");
				dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));
				expect(computedStyles.thumb1.getPropertyValue("left")).toBe("200px");
				expect(computedStyles.thumb2.getPropertyValue("left")).toBe("700px");
			});

			describe("prop: thumbCollisionBehavior", () => {
				function getSliderValues() {
					return page
						.getByRole("slider")
						.elements()
						.map((input) => Number(input.getAttribute("aria-valuenow")));
				}

				function rangeThumbs(count: number) {
					return Array.from({ length: count }, (_, index) =>
						index === 0 ? { index, "data-testid": "thumb1" } : { index },
					);
				}

				it('prevents thumbs from passing each other when set to "none"', async () => {
					const screen = await render(SliderDemo, {
						defaultValue: [20, 40],
						thumbCollisionBehavior: "none",
						style: "width: 1000px",
						track: true,
						thumbs: rangeThumbs(2),
					});

					const sliderControl = screen.getByTestId("control").element();

					vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
						horizontalRect(1000),
					);

					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchmove",
						touchList([{ identifier: 1, clientX: 600, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchend",
						touchList([{ identifier: 1, clientX: 600, clientY: 0 }]),
					);

					expect(getSliderValues()).toEqual([40, 40]);
				});

				it('pushes adjacent thumbs forward when set to "push"', async () => {
					const screen = await render(SliderDemo, {
						defaultValue: [20, 40],
						thumbCollisionBehavior: "push",
						style: "width: 1000px",
						track: true,
						thumbs: rangeThumbs(2),
					});

					const sliderControl = screen.getByTestId("control").element();

					vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
						horizontalRect(1000),
					);

					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchmove",
						touchList([{ identifier: 1, clientX: 650, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchend",
						touchList([{ identifier: 1, clientX: 650, clientY: 0 }]),
					);

					expect(getSliderValues()).toEqual([65, 65]);
				});

				it('allows thumbs to swap when set to "swap"', async () => {
					const screen = await render(SliderDemo, {
						defaultValue: [20, 40],
						thumbCollisionBehavior: "swap",
						style: "width: 1000px",
						track: true,
						thumbs: rangeThumbs(2),
					});

					const sliderControl = screen.getByTestId("control").element();

					vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
						horizontalRect(1000),
					);

					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchmove",
						touchList([{ identifier: 1, clientX: 700, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchend",
						touchList([{ identifier: 1, clientX: 700, clientY: 0 }]),
					);

					expect(getSliderValues()).toEqual([40, 70]);
				});

				it("maintains minimum steps between values when swapping", async () => {
					const screen = await render(SliderDemo, {
						defaultValue: [20, 40, 60],
						minStepsBetweenValues: 10,
						thumbCollisionBehavior: "swap",
						style: "width: 1000px",
						track: true,
						thumbs: rangeThumbs(3),
					});

					const sliderControl = screen.getByTestId("control").element();

					vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(() =>
						horizontalRect(1000),
					);

					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
					);
					dispatch(
						sliderControl,
						"touchmove",
						touchList([{ identifier: 1, clientX: 500, clientY: 0 }]),
					);
					dispatch(
						sliderControl,
						"touchmove",
						touchList([{ identifier: 1, clientX: 550, clientY: 0 }]),
					);
					dispatch(
						sliderControl,
						"touchmove",
						touchList([{ identifier: 1, clientX: 800, clientY: 0 }]),
					);
					dispatch(
						sliderControl,
						"touchend",
						touchList([{ identifier: 1, clientX: 800, clientY: 0 }]),
					);

					expect(getSliderValues()).toEqual([30, 50, 80]);
				});
			});
		});

		describe("positions the thumb when the controlled value changes externally", () => {
			it("single thumb", async () => {
				const screen = await render(SliderControlled, {
					initial: 20,
					buttons: [{ label: "set", value: 55 }],
				});

				const thumbStyles = getComputedStyle(screen.getByTestId("thumb").element());
				expect(thumbStyles.getPropertyValue("left")).toBe("20px");

				dispatch(screen.getByRole("button").element(), "click");
				expect(thumbStyles.getPropertyValue("left")).toBe("55px");
			});

			it("multiple thumbs", async () => {
				const screen = await render(SliderControlled, {
					initial: [20, 50],
					buttons: [{ label: "set", value: [33, 72] }],
				});

				const computedStyles = {
					thumb1: getComputedStyle(screen.getByTestId("thumb").elements()[0]!),
					thumb2: getComputedStyle(screen.getByTestId("thumb").elements()[1]!),
				};

				expect(computedStyles.thumb1.getPropertyValue("left")).toBe("20px");
				expect(computedStyles.thumb2.getPropertyValue("left")).toBe("50px");

				dispatch(screen.getByRole("button").element(), "click");
				expect(computedStyles.thumb1.getPropertyValue("left")).toBe("33px");
				expect(computedStyles.thumb2.getPropertyValue("left")).toBe("72px");
			});
		});

		it("thumb should not go out of bounds when the controlled value goes out of bounds", async () => {
			const screen = await render(SliderControlled, {
				initial: 50,
				buttons: [
					{ label: "max", value: 119.9 },
					{ label: "min", value: -7.31 },
				],
			});

			const thumbStyles = getComputedStyle(screen.getByTestId("thumb").element());
			expect(thumbStyles.getPropertyValue("left")).toBe("50px");

			await userEvent.click(screen.getByRole("button", { name: "max" }).element());
			expect(thumbStyles.getPropertyValue("left")).toBe("100px");

			await userEvent.click(screen.getByRole("button", { name: "min" }).element());
			expect(thumbStyles.getPropertyValue("left")).toBe("0px");
		});
	});
});
