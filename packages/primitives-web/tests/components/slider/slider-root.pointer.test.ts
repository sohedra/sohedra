// Slider.Root under the pointer: onValueChange from a press on the control or a thumb, a drag, a
// key and the thumb's input, which thumb a press drives, the event a form library reads, a range
// that starts out of bounds, and a press in a right-to-left slider.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { flushSync, mount, unmount } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

// Desktop WebKit's `Touch` constructor throws, and its synthetic pointer events don't reach the
// drag the way a press does: the touch and drag cases run in Chromium.
const isWebKit = userAgent.engine.webkit;

const ARROW_RIGHT = "ArrowRight";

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

/** A rect at `left` with no size, for a thumb's `getBoundingClientRect`. */
function pointRect(left: number) {
	return new DOMRect(left, 0, 0, 0);
}

describe("Slider.Root", () => {
	it.skipIf(isWebKit)("should not break when initial value is out of range", async () => {
		const onValueChange = vi.fn();
		const screen = await render(SliderDemo, {
			withValue: true,
			thumbs: 2,
			value: [19, 41],
			min: 20,
			max: 40,
			onValueChange,
		});

		const sliderControl = screen.getByTestId("control").element();

		mockRect(sliderControl);

		dispatch(sliderControl, "touchstart", touchList([{ identifier: 1, clientX: 100, clientY: 0 }]));

		dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 20, clientY: 0 }]));

		expect(screen.getByRole("slider").elements()).toHaveLength(2);

		// Dragging still produces in-range values from the out-of-range starting point.
		expect(onValueChange).toHaveBeenLastCalledWith([24, 40], expect.anything());
	});

	describe.skipIf(isWebKit)("rtl", () => {
		it("should handle RTL", async () => {
			const handleValueChange = vi.fn((newValue: unknown) => newValue);

			const screen = await render(SliderDemo, {
				direction: "rtl",
				value: 30,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			const sliderThumb = screen.getByTestId("thumb").element();
			expect(sliderThumb.style.insetInlineStart).toBe("30%");

			mockRect(sliderControl);

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
			);

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 22, clientY: 0 }]));

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.results[0]?.value).toBe(80);
			expect(handleValueChange.mock.results.at(-1)?.value).toBe(78);
		});
	});

	describe("prop: onValueChange", () => {
		it("is called when clicking on the control", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 50,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderControl, "pointerdown", {
				buttons: 1,
				clientX: 41,
			});

			expect(handleValueChange.mock.calls.length).toBe(1);
		});

		it("is not called when clicking on the thumb", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 50,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			const sliderThumb = screen.getByTestId("thumb").element();

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderThumb, "pointerdown", {
				buttons: 1,
				clientX: 51,
			});

			expect(handleValueChange.mock.calls.length).toBe(0);
		});

		it("should not react to right clicks", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 50,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderControl, "pointerdown", {
				button: 2,
				clientX: 41,
			});

			expect(handleValueChange.mock.calls.length).toBe(0);
		});

		it("provides the change reason for input events", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 30,
				onValueChange: handleValueChange,
			});

			const slider = screen.getByRole("slider").element();
			changeValue(slider, "35");

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			const [, details] = handleValueChange.mock.calls[0]!;
			expect(details.reason).toBe(REASONS.inputChange);
			expect(details.activeThumbIndex).toBe(0);
		});

		it("provides the change reason for keyboard interactions", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 40,
				onValueChange: handleValueChange,
			});

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();
			dispatch(slider, "keydown", { key: ARROW_RIGHT });

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			const [, details] = handleValueChange.mock.calls[0]!;
			expect(details.reason).toBe("keyboard");
		});

		it.skipIf(isWebKit)(
			"shows :focus-visible after keyboard interaction following a pointer press",
			async () => {
				const screen = await render(SliderDemo, { defaultValue: 40 });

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

				expect(slider.matches(":focus-visible")).toBe(false);

				dispatch(slider, "keydown", { key: ARROW_RIGHT });

				await vi.waitFor(() => {
					expect(slider.matches(":focus-visible")).toBe(true);
				});
			},
		);

		it("provides the change reason for track presses", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 0,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderControl, "pointerdown", {
				pointerId: 1,
				pointerType: "mouse",
				button: 0,
				buttons: 1,
				clientX: 80,
				clientY: 0,
			});

			await vi.waitFor(() => {
				expect(handleValueChange.mock.calls.length).toBe(1);
			});
			const [, details] = handleValueChange.mock.calls[0]!;
			expect(details.reason).toBe(REASONS.trackPress);
		});

		it("drags the intended thumb when 3 thumbs are present", async () => {
			const handleValueChange = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 3,
				defaultValue: [10, 40, 60],
				min: 0,
				max: 100,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			const thirdThumb = screen.getByTestId("thumb").elements()[2]!;

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);
			vi.spyOn(thirdThumb, "getBoundingClientRect").mockImplementation(() => pointRect(60));

			dispatch(thirdThumb, "pointerdown", {
				pointerId: 1,
				buttons: 1,
				clientX: 60,
			});

			dispatch(document, "pointermove", {
				pointerId: 1,
				buttons: 1,
				clientX: 80,
			});

			expect(handleValueChange.mock.calls.length).toBeGreaterThan(0);

			const [newValue] = handleValueChange.mock.lastCall ?? [];
			expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(2);
			expect(newValue[0]).toBe(10);
			expect(newValue[1]).toBe(40);
			expect(newValue[2]).not.toBe(60);
		});

		it.each(["thumb drag", "track press"])(
			"keeps focus and the active index on the logical thumb after a swap from a %s",
			async (interaction) => {
				const handleValueChange = vi.fn();
				const handleValueCommitted = vi.fn();

				const screen = await render(SliderDemo, {
					withValue: true,
					thumbs: 2,
					defaultValue: [20, 40],
					thumbCollisionBehavior: "swap",
					onValueChange: handleValueChange,
					onValueCommitted: handleValueCommitted,
				});

				const control = screen.getByTestId("control").element();
				const thumbs = screen.getByTestId("thumb").elements();
				const inputs = screen.getByRole("slider").elements();
				vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
				vi.spyOn(thumbs[0]!, "getBoundingClientRect").mockImplementation(() => pointRect(20));
				vi.spyOn(thumbs[1]!, "getBoundingClientRect").mockImplementation(() => pointRect(40));

				dispatch(interaction === "thumb drag" ? thumbs[0]! : control, "pointerdown", {
					pointerId: 1,
					buttons: 1,
					clientX: 20,
				});
				dispatch(document.body, "pointermove", { pointerId: 1, buttons: 1, clientX: 70 });

				await expect.element(inputs[1]!).toHaveFocus();
				expect(handleValueChange.mock.lastCall?.[0]).toEqual([40, 70]);
				expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(1);

				dispatch(document.body, "pointerup", { pointerId: 1, buttons: 0, clientX: 70 });

				expect(handleValueCommitted).toHaveBeenCalledWith(
					[40, 70],
					expect.objectContaining({ reason: REASONS.drag }),
				);
			},
		);

		it("keeps the original pressed thumb after a canceled swap and commits the next accepted move", async () => {
			const handleValueChange = vi.fn((value, details) => {
				if (Array.isArray(value) && value[1] === 70) {
					details.cancel();
				}
			});
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				defaultValue: [20, 40],
				thumbCollisionBehavior: "swap",
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const control = screen.getByTestId("control").element();
			const firstThumb = screen.getByTestId("thumb").elements()[0]!;
			const firstInput = screen.getByRole("slider").elements()[0]!;
			vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
			vi.spyOn(firstThumb, "getBoundingClientRect").mockImplementation(() => pointRect(20));

			firstInput.focus();

			await settle();
			dispatch(firstThumb, "pointerdown", { pointerId: 1, buttons: 1, clientX: 20 });
			dispatch(document.body, "pointermove", { pointerId: 1, buttons: 1, clientX: 70 });

			await expect.element(firstInput).toHaveFocus();
			expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(1);

			dispatch(document.body, "pointermove", { pointerId: 1, buttons: 1, clientX: 30 });
			dispatch(document.body, "pointerup", { pointerId: 1, buttons: 0, clientX: 30 });

			expect(handleValueChange.mock.lastCall?.[0]).toEqual([30, 40]);
			expect(handleValueChange.mock.lastCall?.[1].activeThumbIndex).toBe(0);
			expect(handleValueCommitted).toHaveBeenCalledWith(
				[30, 40],
				expect.objectContaining({ reason: REASONS.drag }),
			);
		});

		it("should fire only when the value changes", async () => {
			const handleValueChange = vi.fn();
			const screen = await render(SliderDemo, {
				defaultValue: 20,
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderControl, "pointerdown", {
				buttons: 1,
				clientX: 21,
			});

			dispatch(document.body, "pointermove", {
				buttons: 1,
				clientX: 22,
			});
			// Sometimes another event with the same position is fired by the browser.
			dispatch(document.body, "pointermove", {
				buttons: 1,
				clientX: 22,
			});

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[0]![0]).toEqual(21);
			expect(handleValueChange.mock.calls[1]![0]).toEqual(22);
		});

		it.each([
			{ name: "readonly range", value: Object.freeze([2, 1]) },
			{ name: "range", value: [2, 1] },
		] as Array<{ name: string; value: number[] }>)(
			"is called even if the $name did not change",
			async ({ value }) => {
				const handleValueChange = vi.fn();

				const screen = await render(SliderDemo, {
					withValue: true,
					thumbs: 2,
					min: 0,
					max: 5,
					onValueChange: handleValueChange,
					value,
					style: "width: 100px",
				});

				const sliderControl = screen.getByTestId("control").element();

				vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

				// A step is 20px: the thumbs sit at 20px and 40px, and the press at 41px is nearest 40px.
				dispatch(sliderControl, "pointerdown", {
					buttons: 1,
					clientX: 41,
				});

				expect(handleValueChange.mock.calls.length).toBe(1);
				expect(handleValueChange.mock.calls[0]![0]).not.toBe(value);
				expect(handleValueChange.mock.calls[0]![0]).toEqual(value.slice().sort((a, b) => a - b));
			},
		);

		it('should pass "name" and "value" as part of the event.target for onValueChange', async () => {
			const handleValueChange = vi.fn().mockImplementation((_newValue, data) => data.event.target);

			const screen = await render(SliderDemo, {
				withValue: true,
				onValueChange: handleValueChange,
				name: "change-testing",
				value: 3,
			});

			const slider = screen.getByRole("slider").element();

			slider.focus();

			await settle();
			changeValue(slider, 4);

			expect(handleValueChange.mock.calls.length).toBe(1);
			const target = handleValueChange.mock.results[0]?.value;
			expect(target).toEqual({
				name: "change-testing",
				value: 4,
			});
		});

		it("should handle keyboard changes inside a shadow root", async () => {
			const host = document.createElement("div");
			document.body.appendChild(host);
			const shadowRoot = host.attachShadow({ mode: "open" });
			const container = document.createElement("div");
			shadowRoot.appendChild(container);

			const handleValueChange = vi.fn();
			const component = mount(SliderDemo, {
				target: container,
				props: { onValueChange: handleValueChange, name: "shadow", value: 3 },
			});
			flushSync();

			try {
				const slider = shadowRoot.querySelector('input[type="range"]');
				expect(slider).toBeTruthy();

				if (!slider) {
					return;
				}

				(slider as HTMLInputElement).focus();

				await settle();

				slider.dispatchEvent(new KeyboardEvent("keydown", { key: ARROW_RIGHT, bubbles: true }));

				await settle();

				expect(handleValueChange).toHaveBeenCalledTimes(1);
			} finally {
				await unmount(component);
				host.remove();
				await settle();
			}
		});

		it("onValueCommitted is called with the same value as the latest onValueChange when pointerUp occurs at a different location than onValueChange", async () => {
			const handleValueChange = vi.fn();
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				defaultValue: 0,
			});

			const sliderControl = screen.getByTestId("control").element();

			vi.spyOn(sliderControl, "getBoundingClientRect").mockImplementation(horizontalRect);

			dispatch(sliderControl, "pointerdown", {
				buttons: 1,
				clientX: 10,
			});
			dispatch(sliderControl, "pointermove", {
				buttons: 1,
				clientX: 15,
			});
			dispatch(sliderControl, "pointerup", {
				buttons: 1,
				clientX: 20,
			});

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[0]![0]).toBe(10);
			expect(handleValueChange.mock.calls[1]![0]).toBe(15);
			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(15);
			expect(handleValueCommitted.mock.calls[0]![1].reason).toBe("drag");
		});
	});
});
