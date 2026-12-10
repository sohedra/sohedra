// Slider.Control: which thumb a press drives, a press that changes nothing, pointer capture, a
// control whose ref is dropped, touches, canceled gestures, and a range that changes mid-drag.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { Slider } from "#lib/components/slider/index.js";
import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import SliderDemo from "./fixtures/slider-demo.svelte";
import SliderDynamicRange from "./fixtures/slider-dynamic-range.svelte";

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

describe("Slider.Control", () => {
	it("does not apply a tabIndex by default", async () => {
		const screen = await render(SliderDemo, { track: false, defaultValue: 50 });

		await expect.element(screen.getByTestId("control")).not.toHaveAttribute("tabindex");
	});

	it("throws a descriptive error when rendered outside <Slider.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Slider.Control, {})).rejects.toThrow(
				"Sohedra: <Slider.Control> must be placed within <Slider.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("moves the first of several thumbs stacked at the maximum", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: [100, 100, 100],
			onValueChange,
			thumbs: [
				{ index: 0, "data-testid": "thumb-0" },
				{ index: 1, "data-testid": "thumb-1" },
				{ index: 2, "data-testid": "thumb-2" },
			],
		});

		const control = screen.getByTestId("control").element();
		const lastThumb = screen.getByTestId("thumb-2").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		vi.spyOn(lastThumb, "getBoundingClientRect").mockReturnValue(new DOMRect(90, 0, 20, 10));

		dispatch(lastThumb, "pointerdown", { buttons: 1, clientX: 100 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 50 });

		expect(onValueChange).toHaveBeenLastCalledWith(
			[50, 100, 100],
			expect.objectContaining({ activeThumbIndex: 0, reason: "drag" }),
		);
	});

	it("clears the grabbed offset when swapping to a thumb that is not rendered", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: [20, 40],
			thumbCollisionBehavior: "swap",
			onValueChange,
			thumbs: [{ index: 0, "data-testid": "thumb" }],
		});

		const control = screen.getByTestId("control").element();
		const thumb = screen.getByTestId("thumb").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		vi.spyOn(thumb, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 0, 20, 10));

		dispatch(thumb, "pointerdown", { buttons: 1, clientX: 30 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 70 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 80 });

		expect(onValueChange).toHaveBeenLastCalledWith(
			[40, 80],
			expect.objectContaining({ activeThumbIndex: 1, reason: "drag" }),
		);
	});

	it("ignores a drag when collision behavior cannot satisfy the minimum distance", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			value: [20, 40],
			thumbCollisionBehavior: "none",
			minStepsBetweenValues: 50,
			onValueChange,
			thumbs: [{ index: 0, "data-testid": "thumb" }, { index: 1 }],
		});

		const control = screen.getByTestId("control").element();
		const thumb = screen.getByTestId("thumb").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		vi.spyOn(thumb, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 0, 20, 10));

		dispatch(thumb, "pointerdown", { button: 0, buttons: 1, clientX: 20 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 80 });

		expect(onValueChange).not.toHaveBeenCalled();
	});

	it.each([
		{
			name: "horizontal",
			orientation: "horizontal" as const,
			controlRect: new DOMRect(0, 0, 100, 10),
			thumbRect: new DOMRect(40, 0, 20, 10),
			pointer: { clientX: 10, clientY: 5 },
		},
		{
			name: "vertical",
			orientation: "vertical" as const,
			controlRect: new DOMRect(0, 0, 10, 100),
			thumbRect: new DOMRect(0, 40, 10, 20),
			pointer: { clientX: 5, clientY: 90 },
		},
	])(
		"accounts for the thumb size when pressing an inset $name control",
		async ({ orientation, controlRect, thumbRect, pointer }) => {
			const onValueChange = vi.fn();

			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 50,
				orientation,
				thumbAlignment: "edge-client-only",
				onValueChange,
				thumbs: [{ "data-testid": "thumb" }],
			});

			const control = screen.getByTestId("control").element();
			vi.spyOn(control, "getBoundingClientRect").mockReturnValue(controlRect);
			vi.spyOn(screen.getByTestId("thumb").element(), "getBoundingClientRect").mockReturnValue(
				thumbRect,
			);

			dispatch(control, "pointerdown", { button: 0, buttons: 1, ...pointer });

			expect(onValueChange).toHaveBeenCalledWith(
				0,
				expect.objectContaining({ activeThumbIndex: 0, reason: "track-press" }),
			);
		},
	);

	it("preserves single-element array values on track press", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: [25],
			onValueChange,
			onValueCommitted,
		});

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		Object.defineProperties(control, {
			setPointerCapture: { configurable: true, value: vi.fn() },
			hasPointerCapture: { configurable: true, value: () => false },
		});

		dispatch(control, "pointerdown", { button: 0, buttons: 1, clientX: 50 });
		dispatch(document.body, "pointerup", { buttons: 0, clientX: 50 });

		expect(onValueChange.mock.calls[0]![0]).toEqual([50]);
		expect(onValueCommitted.mock.calls[0]![0]).toEqual([50]);
	});

	it("releases pointer capture when the interaction ends", async () => {
		const screen = await render(SliderDemo, { track: false, defaultValue: 20 });

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		const releasePointerCapture = vi.fn();
		Object.defineProperties(control, {
			setPointerCapture: { configurable: true, value: vi.fn() },
			hasPointerCapture: { configurable: true, value: () => true },
			releasePointerCapture: { configurable: true, value: releasePointerCapture },
		});

		dispatch(control, "pointerdown", {
			pointerId: 7,
			pointerType: "mouse",
			button: 0,
			buttons: 1,
			clientX: 40,
		});
		dispatch(document.body, "pointerup", {
			pointerId: 7,
			pointerType: "mouse",
			buttons: 0,
			clientX: 40,
		});

		expect(releasePointerCapture).toHaveBeenCalledWith(7);
	});

	it("degrades safely when a custom render function drops the control ref", async () => {
		const onValueChange = vi.fn();
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const screen = await render(SliderDemo, {
				track: false,
				defaultValue: 20,
				onValueChange,
				dropRef: true,
			});

			dispatch(screen.getByTestId("control").element(), "pointerdown", {
				button: 0,
				buttons: 1,
				clientX: 80,
			});
			expect(onValueChange).not.toHaveBeenCalled();

			await screen.unmount();
		} finally {
			warnSpy.mockRestore();
		}
	});

	it.skipIf(isWebKit)("handles touch interactions that originate on a text node", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: 20,
			onValueChange,
			trackText: true,
		});

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
		const textNode = screen.getByTestId("track-text").element().firstChild!;

		dispatch(textNode, "touchstart", touchList([{ identifier: 1, clientX: 60, clientY: 0 }]));

		expect(onValueChange).toHaveBeenCalledWith(
			60,
			expect.objectContaining({ activeThumbIndex: 0, reason: "track-press" }),
		);
	});

	it.skipIf(isWebKit)("ignores touch interactions when no thumbs are composed", async () => {
		const onValueChange = vi.fn();

		const screen = await render(SliderDemo, {
			track: false,
			defaultValue: 20,
			thumbAlignment: "edge-client-only",
			onValueChange,
			thumbs: [],
		});

		const control = screen.getByTestId("control").element();
		dispatch(control, "touchstart", touchList([{ identifier: 1, clientX: 60, clientY: 0 }]));
		dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 80, clientY: 0 }]));

		expect(onValueChange).not.toHaveBeenCalled();
	});

	describe("cancelled gestures", () => {
		async function renderCancelTestSlider() {
			const onValueChange = vi.fn();
			const onValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				track: false,
				disabled: false,
				defaultValue: 20,
				onValueChange,
				onValueCommitted,
				elsewhere: true,
			});

			const control = screen.getByTestId("control").element();
			vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);
			Object.defineProperties(control, {
				setPointerCapture: { configurable: true, value: vi.fn() },
				hasPointerCapture: { configurable: true, value: () => false },
				releasePointerCapture: { configurable: true, value: vi.fn() },
			});

			return {
				control,
				elsewhere: screen.getByTestId("elsewhere").element(),
				onValueChange,
				onValueCommitted,
				rerender: screen.rerender,
			};
		}

		it.skipIf(isWebKit).each(["touchEnd", "touchCancel"] as const)(
			"ignores %s from another finger during a touch drag",
			async (eventName) => {
				const { control, elsewhere, onValueChange, onValueCommitted } =
					await renderCancelTestSlider();
				const pointer = { pointerId: 1, pointerType: "touch" };
				const firstTouch = touchList([{ identifier: 1, clientX: 40, clientY: 0 }]);
				const secondTouch = touchList([{ identifier: 2, clientX: 90, clientY: 0 }]);

				dispatch(control, "pointerdown", { ...pointer, button: 0, buttons: 1, clientX: 40 });
				dispatch(control, "touchstart", firstTouch);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 70, clientY: 0 }]),
				);
				dispatch(elsewhere, "touchstart", secondTouch);
				dispatch(elsewhere, eventName.toLowerCase(), secondTouch);

				expect(onValueCommitted).not.toHaveBeenCalled();
				await expect.element(control).toHaveAttribute("data-dragging", "");

				const lastTouch = touchList([{ identifier: 1, clientX: 80, clientY: 0 }]);
				dispatch(document.body, "touchmove", lastTouch);
				expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(80);

				dispatch(document.body, "touchcancel", lastTouch);
				expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(
					80,
					expect.objectContaining({ reason: "drag" }),
				);
				await expect.element(control).not.toHaveAttribute("data-dragging");
			},
		);

		it.skipIf(isWebKit).each(["mouse", "pen"])(
			"ends a cancelled %s drag after disabling and re-enabling during a touch drag",
			async (pointerType) => {
				const { control, elsewhere, onValueChange, onValueCommitted, rerender } =
					await renderCancelTestSlider();

				dispatch(control, "pointerdown", {
					pointerId: 1,
					pointerType: "touch",
					button: 0,
					buttons: 1,
					clientX: 40,
				});
				const touches = touchList([{ identifier: 1, clientX: 40, clientY: 0 }]);
				dispatch(control, "touchstart", touches);
				await rerender({ disabled: true });
				dispatch(document.body, "touchcancel", touches);
				await rerender({ disabled: false });

				const pointer = { pointerId: 7, pointerType };
				dispatch(control, "pointerdown", { ...pointer, button: 0, buttons: 1, clientX: 50 });
				dispatch(document.body, "pointermove", { ...pointer, buttons: 1, clientX: 70 });
				dispatch(document.body, "pointercancel", pointer);

				expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(
					70,
					expect.objectContaining({ reason: "drag" }),
				);
				await expect.element(control).not.toHaveAttribute("data-dragging");

				onValueChange.mockClear();
				dispatch(elsewhere, "pointermove", { ...pointer, buttons: 1, clientX: 90 });
				dispatch(elsewhere, "pointerup", { ...pointer, buttons: 0, clientX: 90 });
				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueCommitted).toHaveBeenCalledTimes(1);
			},
		);

		it.each(["mouse", "pen"])(
			"commits and ends a %s drag on pointercancel",
			async (pointerType) => {
				const { control, elsewhere, onValueChange, onValueCommitted } =
					await renderCancelTestSlider();
				const pointer = { pointerId: 7, pointerType };

				dispatch(control, "pointerdown", { ...pointer, button: 0, buttons: 1, clientX: 40 });
				dispatch(document.body, "pointermove", { ...pointer, buttons: 1, clientX: 70 });
				await expect.element(control).toHaveAttribute("data-dragging", "");

				dispatch(document.body, "pointercancel", pointer);

				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.calls[0]![0]).toBe(70);
				await expect.element(control).not.toHaveAttribute("data-dragging");

				onValueChange.mockClear();
				dispatch(elsewhere, "pointerdown", { ...pointer, button: 0, buttons: 1, clientX: 90 });
				dispatch(elsewhere, "pointermove", { ...pointer, buttons: 1, clientX: 90 });
				dispatch(elsewhere, "pointerup", { ...pointer, buttons: 0, clientX: 90 });

				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueCommitted.mock.calls.length).toBe(1);
			},
		);

		it.skipIf(isWebKit)(
			"keeps a touch drag going after pointercancel and commits and ends it on touchcancel",
			async () => {
				const { control, elsewhere, onValueChange, onValueCommitted } =
					await renderCancelTestSlider();
				const pointer = { pointerId: 1, pointerType: "touch" };

				dispatch(control, "pointerdown", { ...pointer, button: 0, buttons: 1, clientX: 40 });
				dispatch(control, "touchstart", touchList([{ identifier: 1, clientX: 40, clientY: 0 }]));
				// Without `touch-action: none`, the browser cancels the pointer once it starts panning.
				dispatch(document.body, "pointercancel", pointer);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 70, clientY: 0 }]),
				);

				expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(70);

				dispatch(
					document.body,
					"touchcancel",
					touchList([{ identifier: 1, clientX: 70, clientY: 0 }]),
				);

				expect(onValueCommitted.mock.calls.length).toBe(1);
				expect(onValueCommitted.mock.calls[0]![0]).toBe(70);
				await expect.element(control).not.toHaveAttribute("data-dragging");

				onValueChange.mockClear();
				const touches = touchList([{ identifier: 2, clientX: 90, clientY: 0 }]);
				dispatch(elsewhere, "pointerdown", { pointerId: 2, pointerType: "touch", buttons: 1 });
				dispatch(elsewhere, "touchstart", touches);
				dispatch(document.body, "touchmove", touches);
				dispatch(elsewhere, "pointerup", { pointerId: 2, pointerType: "touch", buttons: 0 });
				dispatch(document.body, "touchend", touches);

				expect(onValueChange).not.toHaveBeenCalled();
				expect(onValueCommitted.mock.calls.length).toBe(1);
			},
		);
	});

	it("does not resurrect a removed thumb value when the range shrinks mid-drag", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();

		const screen = await render(SliderDynamicRange, {
			initial: [10, 20, 30],
			button: { label: "shrink", value: [10, 20] },
			onValueChange,
			onValueCommitted,
		});

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);

		// Press the last thumb so the pressed index points at index 2.
		dispatch(screen.getByTestId("thumb-2").element(), "pointerdown", { buttons: 1, clientX: 30 });

		// Cache a committed drag value before the range shrinks.
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 50 });
		expect(onValueChange).toHaveBeenCalledWith(
			[10, 20, 100],
			expect.objectContaining({ reason: "drag" }),
		);

		// Shrink the value array while the pointer is still down, removing index 2.
		// `fireEvent.click` avoids dispatching a `pointerup` that would end the drag.
		dispatch(screen.getByRole("button", { name: "shrink" }).element(), "click");
		await vi.waitFor(() => {
			expect(screen.getByRole("slider").elements()).toHaveLength(2);
		});

		onValueChange.mockClear();
		onValueCommitted.mockClear();

		// A subsequent move must not write past the end of the shrunken array.
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 50 });
		dispatch(document.body, "pointerup", { buttons: 0, clientX: 50 });

		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueCommitted).not.toHaveBeenCalled();
	});

	it("does not commit a stale value when the range shrinks mid-drag and the pressed thumb stays valid", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();

		const screen = await render(SliderDynamicRange, {
			initial: [10, 20, 30],
			button: { label: "shrink", value: [10, 20] },
			onValueChange,
			onValueCommitted,
		});

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);

		// Press the middle thumb so the pressed index (1) stays in range after the shrink.
		dispatch(screen.getByTestId("thumb-1").element(), "pointerdown", { buttons: 1, clientX: 20 });

		// Cache a 3-element drag value before the range shrinks.
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 40 });
		expect(onValueChange).toHaveBeenCalled();
		expect(onValueChange.mock.calls.at(-1)?.[0]).toHaveLength(3);

		// Shrink the value array while the pointer is still down. Index 1 is still valid,
		// so the pressed-index guard alone would not invalidate the cached 3-element array.
		dispatch(screen.getByRole("button", { name: "shrink" }).element(), "click");
		await vi.waitFor(() => {
			expect(screen.getByRole("slider").elements()).toHaveLength(2);
		});

		onValueChange.mockClear();
		onValueCommitted.mockClear();

		// Releasing without a reconciling move must not commit the now-mismatched array.
		dispatch(document.body, "pointerup", { buttons: 0, clientX: 40 });

		expect(onValueCommitted).not.toHaveBeenCalled();
	});

	it("clears cached interaction state when the controlled range grows mid-drag", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();

		const screen = await render(SliderDynamicRange, {
			initial: [10, 20],
			button: { label: "grow", value: [10, 20, 30] },
			follow: true,
			onValueChange,
			onValueCommitted,
		});

		const control = screen.getByTestId("control").element();
		vi.spyOn(control, "getBoundingClientRect").mockImplementation(horizontalRect);

		dispatch(screen.getByTestId("thumb-1").element(), "pointerdown", { buttons: 1, clientX: 20 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 40 });
		dispatch(screen.getByRole("button", { name: "grow" }).element(), "click");
		await vi.waitFor(() => {
			expect(screen.getByRole("slider").elements()).toHaveLength(3);
		});

		onValueChange.mockClear();
		onValueCommitted.mockClear();
		dispatch(document.body, "pointerup", { buttons: 0, clientX: 40 });

		expect(onValueCommitted).not.toHaveBeenCalled();

		dispatch(screen.getByTestId("thumb-2").element(), "pointerdown", { buttons: 1, clientX: 30 });
		dispatch(document.body, "pointermove", { buttons: 1, clientX: 80 });
		dispatch(document.body, "pointerup", { buttons: 0, clientX: 80 });

		const nextValue = onValueChange.mock.lastCall?.[0];
		expect(nextValue).toEqual([10, 20, 100]);
		expect(onValueCommitted).toHaveBeenCalledWith(
			nextValue,
			expect.objectContaining({ reason: "drag" }),
		);
	});
});
