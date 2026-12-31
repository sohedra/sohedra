// A thumb under the pointer and touch: the events a press, a drag and a touch send, the focus they
// move, a dropped mouseup, data-dragging only for a drag, and drags with a real mouse.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type {
	SliderRootChangeEventDetails,
	SliderRootCommitEventDetails,
} from "#lib/components/slider/slider-types.js";
import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

// Desktop WebKit's `Touch` constructor throws, and its synthetic pointer events don't reach the
// drag the way a press does: the touch and drag cases run in Chromium.
const isWebKit = userAgent.engine.webkit;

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

type ChangeSpy = (value: unknown, details: SliderRootChangeEventDetails) => void;
type CommitSpy = (value: unknown, details: SliderRootCommitEventDetails) => void;

describe("Slider.Thumb", () => {
	// The cases below dispatch their events on a mocked box, so a press lands on a chosen value;
	// a dispatched pointer has nothing the browser could capture.
	beforeEach(() => {
		const spies = [
			vi.spyOn(Element.prototype, "setPointerCapture").mockImplementation(() => {}),
			vi.spyOn(Element.prototype, "hasPointerCapture").mockReturnValue(false),
			vi.spyOn(Element.prototype, "releasePointerCapture").mockImplementation(() => {}),
		];
		return () => spies.forEach((spy) => spy.mockRestore());
	});

	describe("events", () => {
		it("should call handlers", async () => {
			const handleValueChange = vi.fn<ChangeSpy>();
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				value: 0,
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			const slider = screen.getByRole("slider").element();

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 10 });
			dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 10 });

			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe(10);
			expect(handleValueChange.mock.calls[0]![1].activeThumbIndex).toBe(0);
			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(10);
			expect(handleValueCommitted.mock.calls[0]![1].reason).toBe("track-press");

			slider.focus();

			await settle();

			changeValue(slider, 23);
			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueCommitted.mock.calls.length).toBe(2);
			expect(handleValueCommitted.mock.calls[1]![1].reason).toBe("input-change");
		});

		it.skipIf(isWebKit)("should support touch events", async () => {
			const handleValueChange = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				defaultValue: [20, 30],
				style: "width: 100px",
				onValueChange: handleValueChange,
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			for (const [from, to] of [
				[20, 21],
				[21, 22],
				[22, 22.1],
			] as const) {
				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: from, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: to, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchend",
					touchList([{ identifier: 1, clientX: to, clientY: 0 }]),
				);
			}

			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[0]![0]).toEqual([21, 30]);
			expect(handleValueChange.mock.calls[1]![0]).toEqual([22, 30]);
		});

		it.skipIf(isWebKit)("should only listen to changes from the same touchpoint", async () => {
			const handleValueChange = vi.fn();
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				value: 0,
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderControl, "touchstart", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));
			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(handleValueCommitted.mock.calls.length).toBe(0);

			dispatch(
				document.body,
				"touchstart",
				touchList([{ identifier: 2, clientX: 40, clientY: 0 }]),
			);
			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(handleValueCommitted.mock.calls.length).toBe(0);

			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 1, clientY: 0 }]));
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls.length).toBe(0);

			dispatch(document.body, "touchmove", touchList([{ identifier: 2, clientX: 41, clientY: 0 }]));
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls.length).toBe(0);

			dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 2, clientY: 0 }]));
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls[0]![1].reason).toBe("drag");
		});

		it.skipIf(isWebKit)(
			"does not call onValueCommitted on outside taps after a touch interaction",
			async () => {
				const handleValueCommitted = vi.fn();

				const screen = await render(SliderDemo, {
					defaultValue: 0,
					onValueCommitted: handleValueCommitted,
				});

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				// Drag the slider with touch.
				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 5, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 10, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchend",
					touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
				);

				expect(handleValueCommitted.mock.calls.length).toBe(1);

				// Tapping elsewhere on the page must not commit again.
				dispatch(
					document.body,
					"touchstart",
					touchList([{ identifier: 2, clientX: 80, clientY: 50 }]),
				);
				dispatch(
					document.body,
					"touchend",
					touchList([{ identifier: 2, clientX: 80, clientY: 50 }]),
				);

				expect(handleValueCommitted.mock.calls.length).toBe(1);
			},
		);

		it.skipIf(isWebKit)(
			"removes the document touchend listener after a touch interaction",
			async () => {
				const screen = await render(SliderDemo, { defaultValue: 0 });

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				const addedListeners: EventListenerOrEventListenerObject[] = [];
				const removedListeners: EventListenerOrEventListenerObject[] = [];
				const originalAdd = document.addEventListener.bind(document);
				const originalRemove = document.removeEventListener.bind(document);
				const addEventListenerSpy = vi
					.spyOn(document, "addEventListener")
					.mockImplementation((type, listener, options) => {
						if (type === "touchend" && listener != null) {
							addedListeners.push(listener);
						}
						return originalAdd(type, listener, options);
					});
				const removeEventListenerSpy = vi
					.spyOn(document, "removeEventListener")
					.mockImplementation((type, listener, options) => {
						if (type === "touchend" && listener != null) {
							removedListeners.push(listener);
						}
						return originalRemove(type, listener, options);
					});

				try {
					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 5, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchmove",
						touchList([{ identifier: 1, clientX: 10, clientY: 0 }]),
					);
					dispatch(
						document.body,
						"touchend",
						touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
					);

					// Every `touchend` listener that was added must have been removed.
					expect(addedListeners.length).toBeGreaterThan(0);
					expect(addedListeners.every((listener) => removedListeners.includes(listener))).toBe(
						true,
					);
				} finally {
					addEventListenerSpy.mockRestore();
					removeEventListenerSpy.mockRestore();
				}
			},
		);

		it("should hedge against a dropped mouseup event", async () => {
			const handleValueChange = vi.fn();

			const screen = await render(SliderDemo, { onValueChange: handleValueChange, value: 0 });

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 1 });
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe(1);

			dispatch(document.body, "pointermove", { buttons: 1, clientX: 10 });
			expect(handleValueChange.mock.calls.length).toBe(2);
			expect(handleValueChange.mock.calls[1]![0]).toBe(10);

			dispatch(document.body, "pointermove", { buttons: 0, clientX: 11 });
			// The mouse's button was released, stop the dragging session.
			expect(handleValueChange.mock.calls.length).toBe(2);
		});

		it.skipIf(isWebKit)("should focus the slider when touching", async () => {
			const screen = await render(SliderDemo, { defaultValue: 30 });
			const slider = screen.getByRole("slider").element();
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderControl, "touchstart", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));

			await expect.element(slider).toHaveFocus();
		});

		it("should focus the slider when dragging", async () => {
			const screen = await render(SliderDemo, { defaultValue: 30, step: 10 });
			const slider = screen.getByRole("slider").element();
			const sliderThumb = screen.getByTestId("thumb").element();
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderThumb, "pointerdown", { buttons: 1, clientX: 1 });

			await expect.element(slider).toHaveFocus();
		});

		it.skipIf(isWebKit)("should not override the event.target on touch events", async () => {
			const handleValueChange = vi.fn();
			const handleNativeEvent = vi.fn();
			const handleEvent = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				value: 0,
				onValueChange: handleValueChange,
			});
			screen.container.addEventListener("touchstart", handleEvent);
			document.addEventListener("touchstart", handleNativeEvent);

			try {
				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 0, clientY: 0 }]),
				);

				expect(handleValueChange.mock.calls.length).toBe(0);
				expect(handleNativeEvent.mock.calls.length).toBe(1);
				expect(handleNativeEvent.mock.calls[0]![0]).toHaveProperty("target", sliderControl);
				expect(handleEvent.mock.calls.length).toBe(1);
				expect(handleEvent.mock.calls[0]![0]).toHaveProperty("target", sliderControl);
			} finally {
				document.removeEventListener("touchstart", handleNativeEvent);
			}
		});

		it("should not override the event.target on mouse events", async () => {
			const handleValueChange = vi.fn();
			const handleNativeEvent = vi.fn();
			const handleEvent = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				value: 0,
				onValueChange: handleValueChange,
			});
			screen.container.addEventListener("mousedown", handleEvent);
			document.addEventListener("mousedown", handleNativeEvent);

			try {
				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				dispatch(sliderControl, "mousedown");

				expect(handleValueChange.mock.calls.length).toBe(0);
				expect(handleNativeEvent.mock.calls.length).toBe(1);
				expect(handleNativeEvent.mock.calls[0]![0]).toHaveProperty("target", sliderControl);
				expect(handleEvent.mock.calls.length).toBe(1);
				expect(handleEvent.mock.calls[0]![0]).toHaveProperty("target", sliderControl);
			} finally {
				document.removeEventListener("mousedown", handleNativeEvent);
			}
		});
	});

	describe.skipIf(isWebKit)("dragging state", () => {
		it("should not apply data-dragging for click modality", async () => {
			const screen = await render(SliderDemo, { defaultValue: 90 });

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
			);
			dispatch(document.body, "touchmove", touchList([{ identifier: 1, clientX: 21, clientY: 0 }]));
			await expect.element(sliderControl).not.toHaveAttribute("data-dragging");
			dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));
		});

		it("should apply data-dragging for dragging modality", async () => {
			const screen = await render(SliderDemo, { defaultValue: 90 });

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(
				sliderControl,
				"touchstart",
				touchList([{ identifier: 1, clientX: 20, clientY: 0 }]),
			);
			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
			);
			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
			);

			await expect.element(sliderControl).not.toHaveAttribute("data-dragging");

			dispatch(
				document.body,
				"touchmove",
				touchList([{ identifier: 1, clientX: 200, clientY: 0 }]),
			);

			await expect.element(sliderControl).toHaveAttribute("data-dragging", "");
			dispatch(document.body, "touchend", touchList([{ identifier: 1, clientX: 0, clientY: 0 }]));
			await expect.element(sliderControl).not.toHaveAttribute("data-dragging");
		});
	});
});

describe("Slider.Thumb dragged with a real mouse", () => {
	/** A 200px control whose thumbs are 10px squares, in a 400px Root. */
	const layout = {
		style: "width: 400px",
		track: false,
		controlProps: { style: "width: 200px; height: 20px" },
	};

	it("follows a drag from a press on the control and commits once, on release", async () => {
		const onValueChange = vi.fn();
		const onValueCommitted = vi.fn();
		const screen = await render(SliderDemo, {
			...layout,
			defaultValue: 0,
			onValueChange,
			onValueCommitted,
			thumbs: [{ "data-testid": "thumb", style: "width: 10px; height: 10px" }],
		});
		const thumb = screen.getByTestId("thumb");
		const control = screen.getByTestId("control");

		// Pressed on the control, the thumb jumps under the pointer and keeps no offset from it.
		await userEvent.hover(control, { position: { x: 40, y: 10 } });
		const press = await holdPointer();
		await userEvent.hover(control, { position: { x: 100, y: 10 } });

		await expect.element(thumb).toHaveAttribute("data-dragging", "");
		await expect.element(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "50");
		expect(onValueChange.mock.calls.at(-1)?.[0]).toBe(50);
		expect(onValueCommitted).not.toHaveBeenCalled();

		await press.release();

		await expect.element(thumb).not.toHaveAttribute("data-dragging");
		expect(onValueCommitted).toHaveBeenCalledOnce();
		expect(onValueCommitted.mock.calls[0]![0]).toBe(50);
	});

	it("keeps dragging past the control's end, held at the maximum", async () => {
		const onValueCommitted = vi.fn();
		const screen = await render(SliderDemo, {
			...layout,
			defaultValue: 40,
			onValueCommitted,
			thumbs: [{ "data-testid": "thumb", style: "width: 10px; height: 10px" }],
		});

		await userEvent.hover(screen.getByTestId("thumb"));
		const press = await holdPointer();
		await userEvent.hover(screen.getByTestId("root"), { position: { x: 350, y: 10 } });

		await expect.element(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "100");

		await press.release();

		expect(onValueCommitted.mock.calls.at(-1)?.[0]).toBe(100);
	});

	it("drags only the thumb nearest the press in a range", async () => {
		const onValueCommitted = vi.fn();
		const screen = await render(SliderDemo, {
			...layout,
			defaultValue: [20, 80],
			onValueCommitted,
			thumbs: [
				{ index: 0, style: "width: 10px; height: 10px" },
				{ index: 1, style: "width: 10px; height: 10px" },
			],
		});

		// A press at 25 moves the nearer thumb, the first.
		await userEvent.hover(screen.getByTestId("control"), { position: { x: 50, y: 10 } });
		const press = await holdPointer();
		await userEvent.hover(screen.getByTestId("control"), { position: { x: 120, y: 10 } });
		await press.release();

		const [first, second] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];
		await expect.element(first!).toHaveAttribute("aria-valuenow", "60");
		await expect.element(second!).toHaveAttribute("aria-valuenow", "80");
		expect(onValueCommitted.mock.calls.at(-1)?.[0]).toEqual([60, 80]);
	});
});
