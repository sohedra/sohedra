// Slider.Root's onValueCommitted at the end of a press on the control, a tap, a drag or a key:
// the value it commits, the pointer types it takes, and the canceled changes it leaves out.

import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { cdp, server } from "vitest/browser";

import type {
	SliderRootChangeEventDetails,
	SliderRootCommitEventDetails,
} from "#lib/components/slider/slider-types.js";
import { userAgent } from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

// Desktop WebKit's `Touch` constructor throws, and its synthetic pointer events don't reach the
// drag the way a press does: the touch and drag cases run in Chromium.
const isWebKit = userAgent.engine.webkit;
const isBlink = server.browser === "chromium";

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

/** A zero-size thumb rect at `x`. */
const thumbRectAt = (x: number) => () => new DOMRect(x, 0, 0, 0);

type ChangeSpy = (value: unknown, details: SliderRootChangeEventDetails) => void;
type CommitSpy = (value: unknown, details: SliderRootCommitEventDetails) => void;

/** An `onValueChange` spy that cancels the change while `shouldCancel()` holds. */
function cancelingChangeSpy(shouldCancel: () => boolean) {
	return vi.fn<ChangeSpy>((_value, details) => {
		if (shouldCancel()) {
			details.cancel();
		}
	});
}

describe("Slider.Control", () => {
	describe("prop: onValueCommitted", () => {
		it("single value", async () => {
			const handleValueCommitted = vi.fn((newValue: unknown, eventDetails: { reason: string }) => ({
				newValue,
				reason: eventDetails.reason,
			}));

			const screen = await render(SliderDemo, {
				onValueCommitted: handleValueCommitted,
				defaultValue: 0,
				track: false,
				thumbs: [{}],
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			const slider = screen.getByRole("slider").element();

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 10 });
			dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 10 });

			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.results.at(-1)?.value.newValue).toBe(10);
			expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe("track-press");

			slider.focus();

			await settle();

			changeValue(slider, 23);
			expect(handleValueCommitted.mock.calls.length).toBe(2);
			expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe("input-change");
		});

		it.skipIf(isWebKit).each(["touch", "pen"])("commits a %s track tap", async (pointerType) => {
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				value: 0,
				onValueCommitted: handleValueCommitted,
				track: false,
				thumbs: [{}],
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			const touches = touchList([{ identifier: 1, clientX: 50, clientY: 0 }]);

			// Browsers fire pointer events before the compatibility touch events, including for
			// Apple Pencil.
			dispatch(sliderControl, "pointerdown", {
				pointerType,
				pointerId: 1,
				buttons: 1,
				clientX: 50,
			});
			dispatch(sliderControl, "touchstart", touches);
			dispatch(sliderControl, "pointerup", { pointerType, pointerId: 1, clientX: 50 });
			dispatch(document.body, "touchend", touches);

			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(50);
		});

		// Real touch input, so the browser decides the pointer and compatibility touch event order.
		it.skipIf(!isBlink)("commits a real touch track tap", async () => {
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				defaultValue: 0,
				onValueCommitted: handleValueCommitted,
				track: false,
				controlProps: { style: "width: 200px; height: 20px" },
				thumbs: [{ style: "width: 10px; height: 10px" }],
			});

			const rect = screen.getByTestId("control").element().getBoundingClientRect();
			// The tester renders inside a scaled iframe, and CDP takes top-level page coordinates.
			const frameRect = window.frameElement?.getBoundingClientRect() ?? new DOMRect();
			const scale = frameRect.width / window.innerWidth || 1;
			const touchPoints = [
				{
					x: frameRect.left + (rect.left + rect.width / 2) * scale,
					y: frameRect.top + (rect.top + rect.height / 2) * scale,
				},
			];

			const session = cdp();
			// A real touch leaves the page hovered until a mouse moves: move it in, so parking it
			// off the page before the next test is a move the page hears.
			onTestFinished(async () => {
				await session.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
			});
			await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints });
			await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

			await vi.waitFor(() => {
				expect(handleValueCommitted.mock.calls.length).toBe(1);
			});
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(50);
		});

		it.skipIf(isWebKit)(
			"keeps tracking a touch drag with touch listeners after the browser cancels the pointer",
			async () => {
				const handleValueCommitted = vi.fn();

				const screen = await render(SliderDemo, {
					defaultValue: 0,
					onValueCommitted: handleValueCommitted,
					track: false,
					thumbs: [{}],
				});

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				dispatch(sliderControl, "pointerdown", {
					pointerType: "touch",
					pointerId: 1,
					buttons: 1,
					clientX: 50,
				});
				dispatch(
					sliderControl,
					"touchstart",
					touchList([{ identifier: 1, clientX: 50, clientY: 0 }]),
				);
				// Without `touch-action: none`, the browser cancels the pointer once it starts panning.
				dispatch(sliderControl, "pointercancel", { pointerType: "touch", pointerId: 1 });
				dispatch(
					document.body,
					"touchmove",
					touchList([{ identifier: 1, clientX: 70, clientY: 0 }]),
				);
				dispatch(
					document.body,
					"touchend",
					touchList([{ identifier: 1, clientX: 70, clientY: 0 }]),
				);

				expect(handleValueCommitted.mock.calls.length).toBe(1);
				expect(handleValueCommitted.mock.calls[0]![0]).toBe(70);
			},
		);

		it.skipIf(isWebKit).each(["mouse", "pen", "touch"])(
			"handles a touch press normally after a cancelled %s gesture",
			async (pointerType) => {
				const handleValueChange = vi.fn();
				const handleValueCommitted = vi.fn();
				let preventPointerDown = false;

				const screen = await render(SliderDemo, {
					defaultValue: 0,
					onValueChange: handleValueChange,
					onValueCommitted: handleValueCommitted,
					track: false,
					thumbs: [{}],
					controlProps: {
						onpointerdown: (event: PointerEvent) => {
							if (preventPointerDown) {
								event.preventDefault();
							}
						},
					},
				});

				const sliderControl = screen.getByTestId("control").element();
				mockRect(sliderControl);

				dispatch(sliderControl, "pointerdown", {
					pointerType,
					pointerId: 1,
					buttons: 1,
					clientX: 50,
				});
				if (pointerType === "touch") {
					dispatch(
						sliderControl,
						"touchstart",
						touchList([{ identifier: 1, clientX: 50, clientY: 0 }]),
					);
				}
				expect(handleValueChange.mock.calls.at(-1)?.[0]).toBe(50);
				dispatch(sliderControl, "pointercancel", { pointerType, pointerId: 1 });
				if (pointerType === "touch") {
					dispatch(document.body, "touchcancel");
				}

				handleValueCommitted.mockClear();

				// Harness only: a prevented pointerdown still resets the flag but leaves the press to the
				// touch handler. Whether touch should respect the prevented pointerdown isn't pinned here.
				preventPointerDown = true;
				dispatch(sliderControl, "pointerdown", {
					pointerType: "touch",
					pointerId: 2,
					buttons: 1,
					clientX: 30,
				});
				const touches = touchList([{ identifier: 2, clientX: 30, clientY: 0 }]);
				dispatch(sliderControl, "touchstart", touches);
				expect(handleValueChange.mock.calls.at(-1)?.[0]).toBe(30);

				dispatch(sliderControl, "pointerup", { pointerType: "touch", pointerId: 2, clientX: 30 });
				dispatch(document.body, "touchend", touches);
				expect(handleValueCommitted.mock.calls.length).toBe(1);
				expect(handleValueCommitted.mock.calls[0]![0]).toBe(30);
			},
		);

		it.skipIf(isWebKit).each(["touch", "pen"])(
			"does not change the value on a %s tap on the thumb",
			async (pointerType) => {
				const handleValueChange = vi.fn();

				const screen = await render(SliderDemo, {
					defaultValue: 100,
					step: 3,
					onValueChange: handleValueChange,
					track: false,
				});

				const sliderControl = screen.getByTestId("control").element();
				const thumb = screen.getByTestId("thumb").element();

				mockRect(sliderControl);
				mockRect(thumb, () => new DOMRect(95, 0, 10, 10));

				const touches = touchList([{ identifier: 1, clientX: 100, clientY: 0 }]);

				dispatch(thumb, "pointerdown", { pointerType, pointerId: 1, buttons: 1, clientX: 100 });
				dispatch(thumb, "touchstart", touches);
				dispatch(thumb, "pointerup", { pointerType, pointerId: 1, clientX: 100 });
				dispatch(document.body, "touchend", touches);

				expect(handleValueChange.mock.calls.length).toBe(0);
			},
		);

		// Requires layout: the range drag relies on real thumb measurements.
		it("array value", async () => {
			const handleValueCommitted = vi.fn((newValue: unknown, eventDetails: { reason: string }) => ({
				newValue,
				reason: eventDetails.reason,
			}));

			const screen = await render(SliderDemo, {
				onValueCommitted: handleValueCommitted,
				defaultValue: [10, 20],
				track: false,
				thumbs: [{ index: 0 }, { index: 1 }],
			});

			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			const [thumb1, thumb2] = screen.getByRole("slider").elements() as [HTMLElement, HTMLElement];

			dispatch(thumb2, "pointerdown", { buttons: 1, clientX: 20 });
			dispatch(thumb2, "pointermove", { buttons: 1, clientX: 30 });

			expect(handleValueCommitted.mock.calls.length).toBe(0);

			dispatch(thumb2, "pointerup", { buttons: 1, clientX: 30 });

			expect(handleValueCommitted.mock.calls.length).toBe(1);
			expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe("drag");

			thumb1.focus();

			await settle();

			changeValue(thumb1, 23);
			expect(handleValueCommitted.mock.calls.length).toBe(2);
			expect(handleValueCommitted.mock.results.at(-1)?.value.reason).toBe("input-change");
		});

		it("does not commit a canceled change", async () => {
			const handleValueChange = cancelingChangeSpy(() => true);
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				defaultValue: 50,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				track: false,
				thumbs: [{}],
			});

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();

			dispatch(slider, "keydown", { key: "ArrowRight" });

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "50");
		});

		it("does not commit when keyboard interaction leaves the value unchanged", async () => {
			const handleValueChange = vi.fn();
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				defaultValue: 100,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				track: false,
				thumbs: [{}],
			});

			const slider = screen.getByRole("slider").element();
			slider.focus();
			await settle();

			dispatch(slider, "keydown", { key: "ArrowRight" });

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "100");
		});

		it("does not commit when keyboard interaction leaves a range value unchanged", async () => {
			const handleValueChange = vi.fn();
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				defaultValue: [50, 50],
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const [slider1, slider2] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];
			slider1.focus();
			await settle();

			dispatch(slider1, "keydown", { key: "ArrowRight" });

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(slider1).toHaveAttribute("aria-valuenow", "50");
			await expect.element(slider2).toHaveAttribute("aria-valuenow", "50");
		});

		it("does not commit when thumb press leaves the value unchanged", async () => {
			const handleValueChange = vi.fn();
			const handleValueCommitted = vi.fn();

			const screen = await render(SliderDemo, {
				defaultValue: 50,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
				track: false,
			});

			const control = screen.getByTestId("control").element();
			const thumb = screen.getByTestId("thumb").element();

			mockRect(control);
			mockRect(thumb, thumbRectAt(50));

			dispatch(thumb, "pointerdown", { buttons: 1, clientX: 50 });
			dispatch(document.body, "pointerup", { buttons: 1, clientX: 50 });

			expect(handleValueChange).not.toHaveBeenCalled();
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(screen.getByRole("slider")).toHaveAttribute("aria-valuenow", "50");
		});

		it("does not commit a canceled track press", async () => {
			let cancel = false;
			const handleValueChange = cancelingChangeSpy(() => cancel);
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				defaultValue: 0,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const slider = screen.getByRole("slider").element();
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 10 });
			dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 10 });

			expect(handleValueCommitted).toHaveBeenCalledTimes(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(10);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "10");

			cancel = true;
			handleValueChange.mockClear();
			handleValueCommitted.mockClear();

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 20 });
			dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 20 });

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe(20);
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "10");
		});

		it("does not commit a canceled drag", async () => {
			let cancel = false;
			const handleValueChange = cancelingChangeSpy(() => cancel);
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				defaultValue: 0,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const slider = screen.getByRole("slider").element();
			const thumb = screen.getByTestId("thumb").element();
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);

			dispatch(sliderControl, "pointerdown", { buttons: 1, clientX: 10 });
			dispatch(sliderControl, "pointerup", { buttons: 1, clientX: 10 });

			expect(handleValueCommitted).toHaveBeenCalledTimes(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(10);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "10");

			mockRect(thumb, thumbRectAt(10));

			cancel = true;
			handleValueChange.mockClear();
			handleValueCommitted.mockClear();

			dispatch(thumb, "pointerdown", { buttons: 1, clientX: 10 });
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 20 });
			dispatch(document.body, "pointerup", { buttons: 1, clientX: 20 });

			expect(handleValueChange).toHaveBeenCalledTimes(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe(20);
			expect(handleValueCommitted).not.toHaveBeenCalled();
			await expect.element(slider).toHaveAttribute("aria-valuenow", "10");
		});

		it("commits the last applied value when a later move is canceled", async () => {
			let cancel = false;
			const handleValueChange = cancelingChangeSpy(() => cancel);
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				defaultValue: 20,
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const slider = screen.getByRole("slider").element();
			const thumb = screen.getByTestId("thumb").element();
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);
			mockRect(thumb, thumbRectAt(20));

			dispatch(thumb, "pointerdown", { buttons: 1, clientX: 20 });
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 40 });

			cancel = true;
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 60 });
			dispatch(document.body, "pointerup", { buttons: 1, clientX: 60 });

			expect(handleValueChange).toHaveBeenCalledTimes(2);
			expect(handleValueCommitted).toHaveBeenCalledTimes(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toBe(40);
			await expect.element(slider).toHaveAttribute("aria-valuenow", "40");
		});

		it("commits the last applied range value when a later move is canceled", async () => {
			let cancel = false;
			const handleValueChange = cancelingChangeSpy(() => cancel);
			const handleValueCommitted = vi.fn<CommitSpy>();

			const screen = await render(SliderDemo, {
				withValue: true,
				thumbs: 2,
				defaultValue: [20, 80],
				onValueChange: handleValueChange,
				onValueCommitted: handleValueCommitted,
			});

			const thumb = screen.getByTestId("thumb").elements()[0]!;
			const sliderControl = screen.getByTestId("control").element();
			mockRect(sliderControl);
			mockRect(thumb, thumbRectAt(20));

			dispatch(thumb, "pointerdown", { buttons: 1, clientX: 20 });
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 40 });

			cancel = true;
			dispatch(document.body, "pointermove", { buttons: 1, clientX: 60 });
			dispatch(document.body, "pointerup", { buttons: 1, clientX: 60 });

			const [slider1, slider2] = screen.getByRole("slider").elements() as [
				HTMLElement,
				HTMLElement,
			];

			expect(handleValueChange).toHaveBeenCalledTimes(2);
			expect(handleValueCommitted).toHaveBeenCalledTimes(1);
			expect(handleValueCommitted.mock.calls[0]![0]).toEqual([40, 80]);
			await expect.element(slider1).toHaveAttribute("aria-valuenow", "40");
			await expect.element(slider2).toHaveAttribute("aria-valuenow", "80");
		});
	});
});
