// A swipe on Drawer.SwipeArea over time: the gesture that opens the drawer, its release and the
// swipe that follows into the open drawer.

import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type * as KernelEvent from "#lib/foundation/kernel/kernel-event.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle, nextTask } from "../../kit/kit-frames.js";
import { firePointer, createTouch, fireTouch } from "../../kit/kit-swipe.js";
import DrawerSwipeAreaCase from "./fixtures/drawer-swipe-area-case.svelte";

const eventUtilsMockState = vi.hoisted(() => ({ forceVirtualClick: false }));

vi.mock("#lib/foundation/kernel/kernel-event.js", async (importOriginal) => {
	const actual = await importOriginal<typeof KernelEvent>();
	return {
		...actual,
		isVirtualClick(...args: Parameters<typeof actual.isVirtualClick>) {
			return eventUtilsMockState.forceVirtualClick || actual.isVirtualClick(...args);
		},
	};
});

type Point = { x: number; y: number };

async function swipe(
	element: HTMLElement,
	start: Point,
	end: Point,
	options: {
		input?: "pointer" | "touch";
		pointerType?: "mouse" | "pen";
		beforeRelease?: () => void;
	} = {},
) {
	const { input = "pointer", pointerType = "mouse" } = options;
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
		options.beforeRelease?.();
		fireTouch("touchend", element, {
			touches: [],
			changedTouches: [createTouch(element, { clientX: end.x, clientY: end.y })],
		});
		await Promise.resolve();
		return;
	}
	let time = 1;
	const next = () => (time += 16);
	const init = { pointerId: 1, pointerType, button: 0 };
	firePointer(element, "pointerdown", {
		...init,
		buttons: 1,
		clientX: start.x,
		clientY: start.y,
		timeStamp: time,
	});
	for (const point of [step, end]) {
		firePointer(element, "pointermove", {
			...init,
			buttons: 1,
			clientX: point.x,
			clientY: point.y,
			timeStamp: next(),
		});
	}
	options.beforeRelease?.();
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

/** A pointer event of type `type` from a touch: compatibility events browsers send with touches. */
function dispatchTouchPointerEvent(
	element: Element,
	type: string,
	point: { clientX: number; clientY: number },
) {
	const event = new Event(type, { bubbles: true, cancelable: true });
	Object.defineProperties(event, {
		pointerType: { value: "touch" },
		pointerId: { value: 1 },
		button: { value: 0 },
		buttons: { value: type === "pointerup" || type === "pointercancel" ? 0 : 1 },
		clientX: { value: point.clientX },
		clientY: { value: point.clientY },
	});
	element.dispatchEvent(event);
}

/** A touch tap outside: `pointerdown` alongside `touchstart`/`touchend`, then the click. */
function pressOutsideTouch(target: Element = document.body) {
	const touch = createTouch(target, { clientX: 0, clientY: 0 });
	dispatch(target, "pointerdown", { button: 0, buttons: 1, pointerId: 1, pointerType: "touch" });
	fireTouch("touchstart", target, { touches: [touch] });
	fireTouch("touchend", target, { changedTouches: [touch], touches: [] });
	dispatch(target, "pointerup", { button: 0, buttons: 0, pointerId: 1, pointerType: "touch" });
	dispatch(target, "click");
}

describe("Drawer.SwipeArea", () => {
	// oxlint-disable-next-line vitest/expect-expect -- the assertions run mid-gesture, in beforeRelease
	it("omits frontmost height when an opening drawer has no measured height", async () => {
		await render(DrawerSwipeAreaCase, {
			provider: true,
			swipeDirection: "left",
			popupStyle: "width: 100px; height: 0px",
		});

		await swipeLeft(page.getByTestId("swipe-area").element() as HTMLElement, 100, 40, {
			beforeRelease() {
				expect(
					page.getByTestId("backdrop").element().style.getPropertyValue("--drawer-height"),
				).toBe("");
				expect(page.getByTestId("indent").element().style.getPropertyValue("--drawer-height")).toBe(
					"",
				);
			},
		});
	});

	it("does not prevent a non-cancelable pointer start", async () => {
		await render(DrawerSwipeAreaCase, { withPopup: false });

		const event = new Event("pointerdown", { bubbles: true, cancelable: false });
		Object.defineProperties(event, {
			pointerType: { value: "mouse" },
			pointerId: { value: 1 },
			button: { value: 0 },
			buttons: { value: 1 },
			clientX: { value: 0 },
			clientY: { value: 0 },
		});
		const preventDefaultSpy = vi.spyOn(event, "preventDefault");

		let dispatched = false;
		dispatched = page.getByTestId("swipe-area").element().dispatchEvent(event);
		await settle();
		expect(dispatched).toBe(true);
		expect(event.defaultPrevented).toBe(false);
		expect(preventDefaultSpy).not.toHaveBeenCalled();

		dispatch(page.getByTestId("swipe-area").element(), "pointercancel", {
			pointerType: "mouse",
			pointerId: 1,
		});
	});

	it("ignores compatibility touch pointer gestures with real displacement", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerSwipeAreaCase, { withPopup: false, onOpenChange });
		const swipeArea = page.getByTestId("swipe-area").element();

		dispatchTouchPointerEvent(swipeArea, "pointerdown", { clientX: 0, clientY: 120 });
		dispatchTouchPointerEvent(swipeArea, "pointermove", { clientX: 0, clientY: 40 });
		dispatchTouchPointerEvent(swipeArea, "pointerup", { clientX: 0, clientY: 40 });
		dispatchTouchPointerEvent(swipeArea, "pointercancel", { clientX: 0, clientY: 40 });
		await settle();
		expect(onOpenChange).not.toHaveBeenCalled();

		dispatch(swipeArea, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 10,
			clientY: 120,
			pointerType: "mouse",
		});
		dispatch(swipeArea, "pointercancel", {
			pointerId: 1,
			clientX: 10,
			clientY: 120,
			pointerType: "mouse",
		});

		expect(swipeArea).toHaveAttribute("data-closed", "");
		expect(swipeArea).not.toHaveAttribute("data-swiping");
	});

	it("re-enables outside press dismissal for a touch outside press after opening by swipe", async () => {
		await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;

		await swipeUp(swipeArea, 120, 40, { input: "touch" });

		expect(page.getByTestId("popup").element() as HTMLElement).toHaveAttribute("data-open", "");

		await nextTask();
		await settle();

		// A touch outside press fires `pointerdown` alongside `touchstart`/`touchend`, so it must
		// re-enable dismissal and close the swipe-opened drawer the same way a mouse press does.
		pressOutsideTouch();

		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));

		expect(swipeArea).toHaveAttribute("data-closed", "");
	});

	// The pen row of "does not dismiss from the $pointerType/$input click synthesized by the
	// swipe-open release" (the mouse and touch rows are in drawer-swipe-area.test.ts).
	it("does not dismiss from the pen/pointer click synthesized by the swipe-open release", async () => {
		await render(DrawerSwipeAreaCase);
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;

		await swipeUp(swipeArea, 120, 40, { input: "pointer", pointerType: "pen" });

		expect(page.getByTestId("popup").element() as HTMLElement).toHaveAttribute("data-open", "");

		await nextTask();
		await settle();

		// Trailing synthesized click with no preceding fresh pointerdown.
		const releaseClick = new MouseEvent("click", { bubbles: true, detail: 1 });
		Object.defineProperty(releaseClick, "pointerType", { value: "pen" });
		dispatch(document.body, releaseClick);

		await nextTask();
		await settle();

		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
	});

	it("suppresses a trusted release click that arrives without a preceding pointerdown", async () => {
		// Trusted input runs a microtask checkpoint after each listener, so only it exercises the real
		// ordering between the release guard (document capture) and the outside press check.
		const stopPointerDown = (event: Event) => event.stopPropagation();
		onTestFinished(() => window.removeEventListener("pointerdown", stopPointerDown, true));

		await render(DrawerSwipeAreaCase, {
			outside: "target",
			swipeAreaStyle: "position: fixed; bottom: 0; left: 0; width: 100%; height: 40px",
			popupStyle: "position: fixed; bottom: 0; left: 0; width: 100%; height: 150px",
		});

		// Synthetic swipe: opens the drawer and arms the release guard without the trailing click.
		await swipeUp(page.getByTestId("swipe-area").element() as HTMLElement, 120, 40);
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");

		window.addEventListener("pointerdown", stopPointerDown, true);
		// `force` skips Playwright's actionability check: the drawer's backdrop intercepts the click,
		// which is where a release click would land.
		await userEvent.click(page.getByTestId("outside-target").element(), { force: true });
		window.removeEventListener("pointerdown", stopPointerDown, true);

		await nextTask();
		await settle();

		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");

		// The guard is consumed and restored, so a deliberate outside press now dismisses.
		await userEvent.click(page.getByTestId("outside-target").element(), { force: true });

		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("allows a later click-only activation to dismiss after a swipe", async () => {
		await render(DrawerSwipeAreaCase, {
			outside: "button",
			rootProps: { modal: false },
			popupProps: { initialFocus: false },
		});

		const outside = page.getByRole("button", { name: "Outside", exact: true }).element();
		outside.focus();

		await swipeUp(page.getByTestId("swipe-area").element() as HTMLElement, 120, 40);
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");
		expect(outside).toHaveFocus();

		await userEvent.keyboard("{Enter}");

		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("allows a later pointerless virtual click to dismiss when the release has no click", async () => {
		await render(DrawerSwipeAreaCase, {
			outside: "button",
			rootProps: { modal: false },
			popupProps: { initialFocus: false },
		});

		await swipeUp(page.getByTestId("swipe-area").element() as HTMLElement, 120, 40, {
			input: "touch",
		});
		expect(page.getByTestId("popup").element()).toHaveAttribute("data-open", "");

		eventUtilsMockState.forceVirtualClick = true;
		try {
			const virtualClick = new MouseEvent("click", { bubbles: true, detail: 1 });
			Object.defineProperty(virtualClick, "pointerType", { value: "" });
			dispatch(page.getByRole("button", { name: "Outside", exact: true }).element(), virtualClick);
		} finally {
			eventUtilsMockState.forceVirtualClick = false;
		}

		await vi.waitFor(() => expect(page.getByTestId("popup").query()).toBe(null));
	});

	it("keeps the swipe-area movement on the popup when re-grabbed during close", async () => {
		// The viewport's open reset must not zero the movement the swipe area writes on the render
		// that reopens a popup still mounted for its exit animation.
		const style = document.createElement("style");
		style.textContent = `
			@keyframes swipe-regrab-exit { to { opacity: 0; } }
			.swipe-regrab-popup { height: 200px; }
			.swipe-regrab-popup[data-ending-style] { animation: swipe-regrab-exit 200ms; }
		`;
		document.head.append(style);
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		onTestFinished(() => {
			style.remove();
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});

		await render(DrawerSwipeAreaCase, { popupClass: "swipe-regrab-popup", withClose: true });
		const swipeArea = page.getByTestId("swipe-area").element() as HTMLElement;

		await swipeUp(swipeArea, 220, 20);
		expect(swipeArea).toHaveAttribute("data-open", "");

		const popup = page.getByTestId("popup").element() as HTMLElement;

		// Begin closing; the exit animation keeps the popup mounted while it plays.
		(page.getByRole("button", { name: "Close", exact: true }).element() as HTMLElement).click();
		await settle();
		await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

		// Re-grab mid-exit: one move locks the direction, reopens the drawer and writes the movement
		// (200 - 80 = 120px of remaining travel).
		dispatch(swipeArea, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 10,
			clientY: 120,
			pointerType: "mouse",
		});
		dispatch(swipeArea, "pointermove", {
			pointerId: 1,
			clientX: 10,
			clientY: 40,
			buttons: 1,
			pointerType: "mouse",
		});

		expect(swipeArea).toHaveAttribute("data-open", "");
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("120px");
	});
});

describe("Drawer.SwipeArea in a scroll container", () => {
	const touchesAt = (target: Element, clientX: number, clientY: number) => ({
		touches: [createTouch(target, { clientX, clientY })],
	});

	/** A touch on the swipe area: a start at the first point, then a move to each later one. */
	function touchDrag(points: readonly (readonly [number, number])[]) {
		const swipeArea = page.getByTestId("swipe-area").element();
		const [[startX, startY], ...moves] = points;
		fireTouch("touchstart", swipeArea, touchesAt(swipeArea, startX, startY));
		for (const [x, y] of moves) {
			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, x, y));
		}
		return swipeArea;
	}

	describe("touch arbitration", () => {
		it("starts a swipe over a cross-axis scroller once the swipe axis passes the slop", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});

			const swipeArea = touchDrag([
				[100, 100],
				[101, 103],
			]);
			expect(swipeArea).not.toHaveAttribute("data-swiping");

			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, 101, 120));
			expect(swipeArea).toHaveAttribute("data-swiping", "");
		});

		it("does not start a swipe when a cross-axis drag over a cross-axis scroller wins the gesture", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});

			const swipeArea = touchDrag([
				[100, 100],
				[120, 101],
				[140, 130],
			]);

			expect(swipeArea).not.toHaveAttribute("data-swiping");
		});

		it("starts the swipe from the start edge of a same-axis scroller on a move toward it", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "y",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});
			expect(page.getByTestId("scroll").element().scrollTop).toBe(0);

			const swipeArea = touchDrag([[100, 100]]);
			expect(swipeArea).not.toHaveAttribute("data-swiping");

			fireTouch("touchmove", swipeArea, touchesAt(swipeArea, 100, 130));
			expect(swipeArea).toHaveAttribute("data-swiping", "");
		});

		it("does not start the swipe over a same-axis scroller away from its start edge", async () => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "y",
				swipeDirection: "down",
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			scroll.scrollTop = 50;
			expect(scroll.scrollTop).toBe(50);

			const swipeArea = touchDrag([
				[100, 100],
				[100, 130],
				[100, 160],
			]);

			expect(swipeArea).not.toHaveAttribute("data-swiping");
		});
	});

	it.each([true, false])(
		"opens on a single touch move flick inside a cross-axis scroll container (cancelable: %s)",
		async (cancelable) => {
			await render(DrawerSwipeAreaCase, {
				withPopup: false,
				scroller: "x",
				swipeAreaStyle: "height: 200px",
			});
			const scroll = page.getByTestId("scroll").element();
			expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);

			const swipeArea = touchDrag([[10, 120]]);
			fireTouch("touchmove", swipeArea, { ...touchesAt(swipeArea, 10, 40), cancelable });
			fireTouch("touchend", swipeArea, {
				touches: [],
				changedTouches: [createTouch(swipeArea, { clientX: 10, clientY: 40 })],
			});
			await Promise.resolve();

			expect(swipeArea).toHaveAttribute("data-open", "");
		},
	);
});
