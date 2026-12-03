// Drawer.SwipeArea: the area a swipe opens a closed drawer from, its state, which pointers and
// directions it takes, and the press that ends its opening gesture.

import type { DialogStore } from "@sohedra/primitives-core/dialog";
import type { Component } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerSwipeAreaState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";
import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch } from "../../kit/kit-events.js";
import { settle, nextTask } from "../../kit/kit-frames.js";
import { firePointer, createTouch, fireTouch } from "../../kit/kit-swipe.js";
import DrawerSwipeAreaCase from "./fixtures/drawer-swipe-area-case.svelte";
import DrawerWrapperClosed from "./fixtures/drawer-wrapper-closed.svelte";

type Point = { x: number; y: number };

async function swipe(
	element: HTMLElement,
	start: Point,
	end: Point,
	options: {
		input?: "pointer" | "touch";
		timeStepMs?: number;
		beforeRelease?: (next: () => number) => void | Promise<void>;
	} = {},
) {
	const { input = "pointer", timeStepMs = 16 } = options;
	const step = {
		x: start.x + (end.x === start.x ? 0 : Math.sign(end.x - start.x)),
		y: start.y + (end.y === start.y ? 0 : Math.sign(end.y - start.y)),
	};
	if (input === "touch") {
		for (const [type, point] of [
			["touchstart", start],
			["touchmove", step],
			["touchmove", end],
		] as const) {
			fireTouch(type, element, {
				touches: [createTouch(element, { clientX: point.x, clientY: point.y })],
			});
			await Promise.resolve();
		}
		await options.beforeRelease?.(() => 0);
		fireTouch("touchend", element, {
			touches: [],
			changedTouches: [createTouch(element, { clientX: end.x, clientY: end.y })],
		});
		await Promise.resolve();
		return;
	}
	let time = 1;
	const next = () => (time += timeStepMs);
	const init = { pointerId: 1, pointerType: "mouse", button: 0 };
	firePointer(element, "pointerdown", {
		...init,
		buttons: 1,
		clientX: start.x,
		clientY: start.y,
		timeStamp: time,
	});
	firePointer(element, "pointermove", {
		...init,
		buttons: 1,
		clientX: step.x,
		clientY: step.y,
		timeStamp: next(),
	});
	firePointer(element, "pointermove", {
		...init,
		buttons: 1,
		clientX: end.x,
		clientY: end.y,
		timeStamp: next(),
	});
	await options.beforeRelease?.(next);
	firePointer(element, "pointerup", {
		...init,
		buttons: 0,
		clientX: end.x,
		clientY: end.y,
		timeStamp: next(),
	});
	await Promise.resolve();
}

const swipeUp = (element: HTMLElement, startY: number, endY: number, options = {}) =>
	swipe(element, { x: 10, y: startY }, { x: 10, y: endY }, options);
const swipeLeft = (element: HTMLElement, startX: number, endX: number, options = {}) =>
	swipe(element, { x: startX, y: 10 }, { x: endX, y: 10 }, options);

/** A real outside press: a `pointerdown`, then the release and its click. */
function pressOutside(target: Element = document.body) {
	dispatch(target, "pointerdown", { button: 0, buttons: 1, pointerType: "mouse" });
	dispatch(target, "pointerup", { button: 0, buttons: 0, pointerType: "mouse" });
	dispatch(target, "click");
}

const MOUSE = { pointerId: 1, pointerType: "mouse" };

/** Presses the swipe area and drags it up far enough to open the drawer. */
function swipeOpen(swipeArea: Element, startY = 120) {
	dispatch(swipeArea, "pointerdown", {
		...MOUSE,
		button: 0,
		buttons: 1,
		clientX: 10,
		clientY: startY,
	});
	dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 10, clientY: startY - 1 });
	dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 10, clientY: startY - 40 });
}

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.SwipeArea as the conformance suite sees it: in a closed Root.
 */
const swipeAreaSetup: ConformanceSetup<DrawerSwipeAreaState> = {
	part: Drawer.SwipeArea as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperClosed as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.SwipeArea" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-closed.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Drawer.SwipeArea", () => swipeAreaSetup);

describe("Drawer.SwipeArea", () => {
	it("opens the drawer when swiped in the open direction", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		expect(swipeArea).toHaveAttribute("data-closed", "");
		await swipeUp(swipeArea, 120, 40);
		expect(swipeArea).toHaveAttribute("data-open", "");
	});

	it("does not open when the swipe direction never locks to the open direction", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerSwipeAreaCase, { withPopup: false, onOpenChange });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		await swipe(swipeArea, { x: 10, y: 120 }, { x: 70, y: 118 });
		expect(swipeArea).toHaveAttribute("data-closed", "");
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("prevents default pointer down for non-touch swipes", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false });
		const notCanceled = dispatch(
			page.getByTestId("swipe-area").element() as HTMLElement,
			"pointerdown",
			{
				button: 0,
				buttons: 1,
				pointerId: 1,
				clientX: 10,
				clientY: 120,
				pointerType: "mouse",
			},
		);
		expect(notCanceled).toBe(false);
	});

	it("does not open the drawer when disabled", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false, disabled: true });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		await swipeUp(swipeArea, 120, 40);
		expect(swipeArea).toHaveAttribute("data-closed", "");
		expect(swipeArea).toHaveAttribute("data-disabled", "");
	});

	it("respects custom swipeDirection", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false, swipeDirection: "left" });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		expect(swipeArea).toHaveAttribute("data-swipe-direction", "left");
		await swipeLeft(swipeArea, 120, 40);
		expect(swipeArea).toHaveAttribute("data-open", "");
	});

	it("synchronizes overshoot styles across the popup, backdrop, and provider indent", async () => {
		await render(DrawerSwipeAreaCase, {
			provider: true,
			swipeDirection: "left",
			popupStyle: "width: 100px; height: 100px",
		});
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		const indent = page.getByTestId("indent").element();

		await swipeLeft(swipeArea, 200, -50, {
			beforeRelease(next: () => number) {
				const popup = page.getByTestId("popup").element() as HTMLElement;
				const backdrop = page.getByTestId("backdrop").element();
				expect(
					Number.parseFloat(popup.style.getPropertyValue("--drawer-swipe-movement-x")),
				).toBeCloseTo(-Math.sqrt(150));
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
				expect(popup.style.transition).toBe("none");
				expect(backdrop).toHaveAttribute("data-swiping", "");
				expect(backdrop.style.getPropertyValue("--drawer-height")).toBe("100px");
				expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("1");
				expect(indent.style.getPropertyValue("--drawer-height")).toBe("100px");

				const init = { buttons: 1, pointerId: 1, pointerType: "mouse", clientY: 0 };
				firePointer(swipeArea, "pointermove", { ...init, clientX: 200, timeStamp: next() });
				expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
				expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
				firePointer(swipeArea, "pointermove", { ...init, clientX: -50, timeStamp: next() });
			},
		});

		const backdrop = page.getByTestId("backdrop").element();
		expect(backdrop).not.toHaveAttribute("data-swiping");
		expect(backdrop.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
	});

	it("opens the drawer when swiped with touch events", async () => {
		await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		await swipeUp(swipeArea, 120, 40, { input: "touch" });
		expect(swipeArea).toHaveAttribute("data-open", "");
		expect(page.getByTestId("popup").element() as HTMLElement).toHaveAttribute("data-open", "");
	});

	it("applies data-swiping during an active swipe gesture", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		await swipeUp(swipeArea, 120, 40, {
			beforeRelease() {
				expect(swipeArea).toHaveAttribute("data-swiping", "");
			},
		});
		expect(swipeArea).not.toHaveAttribute("data-swiping");
	});

	it.each(["pointer", "touch"] as const)(
		"re-enables outside press dismissal after opening by %s swipe",
		async (input) => {
			await render(DrawerSwipeAreaCase);
			const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
			await swipeUp(swipeArea, 120, 40, { input });
			expect(page.getByTestId("popup").element() as HTMLElement).toHaveAttribute("data-open", "");
			await nextTask();
			await settle();
			pressOutside();
			await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
			expect(swipeArea).toHaveAttribute("data-closed", "");
		},
	);

	it.each(["pointer", "touch"] as const)(
		"does not dismiss from the click synthesized by the %s swipe-open release",
		async (input) => {
			await render(DrawerSwipeAreaCase);
			const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
			await swipeUp(swipeArea, 120, 40, { input });
			expect(page.getByTestId("popup").element() as HTMLElement).toHaveAttribute("data-open", "");
			await nextTask();
			await settle();
			// The trailing click, with no fresh pointerdown before it.
			dispatch(document.body, new MouseEvent("click", { bubbles: true, detail: 1 }));
			await nextTask();
			await settle();
			expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
		},
	);

	it("uses a size-based swipe threshold by default", async () => {
		await render(DrawerSwipeAreaCase, { popupStyle: "height: 200px" });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		// Past the flick window (80ms) between moves, so distance decides.
		await swipeUp(swipeArea, 200, 130, { timeStepMs: 100 });
		expect(swipeArea).toHaveAttribute("data-closed", "");
		await vi.waitFor(() =>
			expect(page.getByTestId("popup").query() as HTMLElement | null).toBe(null),
		);
		await swipeUp(swipeArea, 200, 80, { timeStepMs: 100 });
		expect(swipeArea).toHaveAttribute("data-open", "");
	});

	it("opens on a quick flick whose only move is already released (buttons: 0)", async () => {
		await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		const init = { pointerId: 1, pointerType: "mouse", clientX: 10 };
		firePointer(swipeArea, "pointerdown", {
			...init,
			button: 0,
			buttons: 1,
			clientY: 120,
			timeStamp: 1,
		});
		firePointer(swipeArea, "pointermove", { ...init, buttons: 0, clientY: 40, timeStamp: 16 });
		expect(swipeArea).toHaveAttribute("data-open", "");
		expect(swipeArea).not.toHaveAttribute("data-swiping");
		pressOutside();
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("commits a released-move quick flick exactly once when a real pointerup trails it", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerSwipeAreaCase, { onOpenChange });
		const swipeArea = page.getByTestId("swipe-area").element();
		const init = { pointerId: 1, pointerType: "mouse", clientX: 10 };
		firePointer(swipeArea, "pointerdown", {
			...init,
			button: 0,
			buttons: 1,
			clientY: 120,
			timeStamp: 1,
		});
		firePointer(swipeArea, "pointermove", { ...init, buttons: 0, clientY: 40, timeStamp: 16 });
		firePointer(swipeArea, "pointerup", {
			...init,
			button: 0,
			buttons: 0,
			clientY: 40,
			timeStamp: 20,
		});
		expect(swipeArea).toHaveAttribute("data-open", "");
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: "swipe" }));
	});

	it("opens on a quick flick that lands its whole travel in a single touch move", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false });
		const swipeArea = page.getByTestId("swipe-area").element();
		fireTouch("touchstart", swipeArea, {
			touches: [createTouch(swipeArea, { clientX: 10, clientY: 120 })],
		});
		fireTouch("touchmove", swipeArea, {
			touches: [createTouch(swipeArea, { clientX: 10, clientY: 40 })],
		});
		fireTouch("touchend", swipeArea, {
			touches: [],
			changedTouches: [createTouch(swipeArea, { clientX: 10, clientY: 40 })],
		});
		expect(swipeArea).toHaveAttribute("data-open", "");
	});

	it("does not open on an in-place press-release without movement", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerSwipeAreaCase, { withPopup: false, onOpenChange });
		const swipeArea = page.getByTestId("swipe-area").element();
		const init = { pointerId: 1, pointerType: "mouse", clientX: 10, clientY: 120 };
		firePointer(swipeArea, "pointerdown", { ...init, button: 0, buttons: 1, timeStamp: 1 });
		firePointer(swipeArea, "pointermove", { ...init, buttons: 0, timeStamp: 16 });
		firePointer(swipeArea, "pointerup", { ...init, button: 0, buttons: 0, timeStamp: 32 });
		expect(swipeArea).toHaveAttribute("data-closed", "");
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("does not open a horizontal drawer on a stationary pointer move", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerSwipeAreaCase, { withPopup: false, onOpenChange, swipeDirection: "left" });
		const swipeArea = page.getByTestId("swipe-area").element();
		const init = { pointerId: 1, pointerType: "mouse", clientX: 100, clientY: 10 };
		dispatch(swipeArea, "pointerdown", { ...init, button: 0, buttons: 1 });
		dispatch(swipeArea, "pointermove", { ...init, buttons: 1 });
		expect(onOpenChange).not.toHaveBeenCalled();
		dispatch(swipeArea, "pointerup", init);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("does not apply or close swipe state when a controlled parent rejects opening", async () => {
		const onOpenChange = vi.fn((open: boolean, details: { cancel(): void }) => {
			if (open) {
				details.cancel();
			}
		});
		await render(DrawerSwipeAreaCase, { onOpenChange });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		await swipeUp(swipeArea, 120, 40);
		expect(swipeArea).toHaveAttribute("data-closed", "");
		expect(onOpenChange.mock.calls.every(([open]) => open)).toBe(true);
	});

	it("cancels an active opening gesture when the swipe area becomes disabled", async () => {
		const screen = await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;
		const init = { pointerId: 1, pointerType: "mouse", clientX: 10, buttons: 1 };
		firePointer(swipeArea, "pointerdown", { ...init, button: 0, clientY: 120, timeStamp: 1 });
		firePointer(swipeArea, "pointermove", { ...init, clientY: 119, timeStamp: 17 });
		firePointer(swipeArea, "pointermove", { ...init, clientY: 60, timeStamp: 33 });
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-swiping", "");
		await screen.rerender({ disabled: true });
		expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-swiping");
		expect(swipeArea).toHaveAttribute("data-disabled", "");
		// The gesture's cleanup turned outside presses back on.
		pressOutside();
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it.each([
		["a swipe-open gesture is interrupted", false],
		["a context menu interrupts swipe-open", true],
	])("re-enables outside press dismissal when %s", async (_name, contextMenu) => {
		await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element();
		swipeOpen(swipeArea);
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
		expect(swipeArea).toHaveAttribute("data-open", "");
		// A right click takes over: the gesture is canceled.
		dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 2, clientX: 10, clientY: 60 });
		if (contextMenu) {
			dispatch(swipeArea, "contextmenu", { button: 2, clientX: 10, clientY: 60 });
		}
		await nextTask();
		await settle();
		pressOutside();
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
		expect(swipeArea).toHaveAttribute("data-closed", "");
	});

	it("keeps the drawer open when the release click follows a mid-gesture disable", async () => {
		const screen = await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element();
		dispatch(swipeArea, "pointerdown", {
			...MOUSE,
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 100,
		});
		dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 0, clientY: 99 });
		dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 0, clientY: 40 });
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
		await screen.rerender({ disabled: true });
		// The release's click, with no fresh pointerdown, must not dismiss the drawer.
		dispatch(document.body, new MouseEvent("click", { bubbles: true, detail: 1 }));
		await nextTask();
		await settle();
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
		pressOutside();
		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("opens from the rendered transform distance in either horizontal direction", async () => {
		await render(DrawerSwipeAreaCase, {
			rootProps: { swipeDirection: "left" },
			swipeDirection: "right",
			popupStyle: "width: 100px; box-sizing: border-box; transform: matrix(1, 0, 0, 1, 60, 0)",
		});
		const swipeArea = page.getByTestId("swipe-area").element();
		dispatch(swipeArea, "pointerdown", {
			...MOUSE,
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 10,
		});
		dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 1, clientY: 10 });
		dispatch(swipeArea, "pointermove", { ...MOUSE, buttons: 1, clientX: 40, clientY: 10 });
		expect(
			Number.parseFloat(
				page.getByTestId("popup").element().style.getPropertyValue("--drawer-swipe-movement-x"),
			),
		).toBeCloseTo(-20);
		dispatch(swipeArea, "pointerup", { ...MOUSE, button: 0, buttons: 0, clientX: 40, clientY: 10 });
		expect(swipeArea).toHaveAttribute("data-open", "");
	});

	it("follows a swipe area id change", async () => {
		let store: DialogStore<unknown, WebTypes> | null = null;
		const screen = await render(DrawerSwipeAreaCase, {
			withPopup: false,
			swipeAreaId: "first",
			onStore: (value: DialogStore<unknown, WebTypes>) => (store = value),
		});
		const swipeArea = page.getByTestId("swipe-area").element();
		expect(store!.popup.triggers.getById("first")).toBe(swipeArea);
		await screen.rerender({ swipeAreaId: "second" });
		expect(store!.popup.triggers.getById("first")).toBeUndefined();
		expect(store!.popup.triggers.getById("second")).toBe(swipeArea);
		expect(store!.popup.triggers.size).toBe(1);
	});
});
