// Drawer.Viewport and what the browser does with a touch: native scrolling in and presses from
// portaled descendants, legacy swipe-ignore, pen input, a scrollable ancestor and the page's scroll
// edge, and the selection handles a long press shows.

import { createRawSnippet } from "svelte";
import { describe, expect, it, vi, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createTouch, createTouchEvent, firePointer, fireTouch } from "../../kit/kit-swipe.js";
import DrawerViewportCase from "./fixtures/drawer-viewport-case.svelte";

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup.trim() }));

function pointAt(resolve: (x: number, y: number) => Element | null) {
	const original = document.elementFromPoint;
	document.elementFromPoint = resolve;
	return () => {
		document.elementFromPoint = original;
	};
}

function defineSize(element: Element, sizes: Record<string, number>) {
	for (const [name, value] of Object.entries(sizes)) {
		Object.defineProperty(element, name, { value, configurable: true });
	}
}

const touchAt = (target: Element, clientX: number, clientY: number) => ({
	touches: [createTouch(target, { clientX, clientY })],
});
const liftAt = (target: Element, clientX: number, clientY: number) => ({
	changedTouches: [createTouch(target, { clientX, clientY })],
});

function scrollable(element: HTMLElement, scrollTop: number) {
	Object.defineProperty(element, "scrollHeight", { value: 120, configurable: true });
	Object.defineProperty(element, "clientHeight", { value: 40, configurable: true });
	element.scrollTop = scrollTop;
}

const DRAWER_TEXT = html(`<span>Drawer</span>`);

const MOUSE = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };

describe("Drawer.Viewport", () => {
	it("does not prevent native touch scrolling in portaled descendants", async () => {
		await render(DrawerViewportCase, { content: "portaled" });

		const portaledPopup = page.getByTestId("portaled-popup").element();
		const restore = pointAt(() => portaledPopup);

		try {
			fireTouch("touchstart", portaledPopup, touchAt(portaledPopup, 0, 0));

			const touchMove = createTouchEvent("touchmove", touchAt(portaledPopup, 0, 40));
			portaledPopup.dispatchEvent(touchMove);

			expect(touchMove.defaultPrevented).toBe(false);
		} finally {
			restore();
		}
	});

	it.each(["mouse", "pen"])(
		"does not start a %s swipe when dragging from a portaled descendant onto the drawer",
		async (pointerType) => {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, { content: "portaled", onOpenChange });
			const portaledPopup = page.getByTestId("portaled-popup").element();
			const popup = page.getByTestId("popup").element();
			const backdrop = page.getByTestId("backdrop").element();
			defineSize(popup, { offsetHeight: 200 });
			let atPoint: Element = portaledPopup;
			onTestFinished(pointAt(() => atPoint));
			const init = { pointerId: 1, pointerType, clientX: 0 };

			firePointer(portaledPopup, "pointerdown", {
				...init,
				button: 0,
				buttons: 1,
				clientY: 0,
				timeStamp: 1000,
			});
			atPoint = popup;
			firePointer(popup, "pointermove", { ...init, buttons: 1, clientY: 20, timeStamp: 1020 });
			firePointer(popup, "pointermove", { ...init, buttons: 1, clientY: 140, timeStamp: 1040 });

			expect(backdrop).not.toHaveAttribute("data-swiping");

			firePointer(popup, "pointerup", {
				...init,
				button: 0,
				buttons: 0,
				clientY: 140,
				timeStamp: 1060,
			});

			expect(onOpenChange).not.toHaveBeenCalled();
		},
	);

	it("does not ignore a touch swipe on the drawer after a pen pointerdown in a portaled descendant", async () => {
		await render(DrawerViewportCase, { content: "portaled" });
		const portaledPopup = page.getByTestId("portaled-popup").element();
		const popup = page.getByTestId("popup").element();
		const backdrop = page.getByTestId("backdrop").element();
		let atPoint: Element = portaledPopup;
		onTestFinished(pointAt(() => atPoint));
		expect(backdrop).not.toHaveAttribute("data-swiping");

		firePointer(portaledPopup, "pointerdown", {
			pointerId: 1,
			pointerType: "pen",
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY: 0,
			timeStamp: 1000,
		});
		atPoint = popup;
		fireTouch("touchstart", popup, touchAt(popup, 0, 0));

		expect(backdrop).toHaveAttribute("data-swiping", "");
	});

	it("still allows touch swipes from elements with legacy data-swipe-ignore", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, {
			content: "body",
			onOpenChange,
			rootProps: { swipeDirection: "down" },
			body: html(`<div data-testid="target" data-swipe-ignore>Action</div>`),
		});

		const target = page.getByTestId("target").element();
		const backdrop = page.getByTestId("backdrop").element();
		const restore = pointAt(() => target);

		try {
			fireTouch("touchstart", target, touchAt(target, 0, 0));
			fireTouch("touchmove", target, touchAt(target, 0, 40));
			await settle();

			expect(backdrop).toHaveAttribute("data-swiping", "");

			fireTouch("touchend", target, liftAt(target, 0, 80));
			await settle();
		} finally {
			restore();
		}
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("treats pen interactions on Drawer.Content as non-touch swipes", async () => {
		await render(DrawerViewportCase, {
			content: "content-body",
			rootProps: { swipeDirection: "down" },
			body: html(`<button type="button" data-testid="button">Action</button>`),
		});

		const button = page.getByTestId("button").element();
		const backdrop = page.getByTestId("backdrop").element();
		const restore = pointAt(() => button);

		try {
			const pointerDownEvent = new Event("pointerdown", { bubbles: true, cancelable: true });
			Object.defineProperties(pointerDownEvent, {
				button: { value: 0 },
				buttons: { value: 1 },
				pointerId: { value: 1 },
				pointerType: { value: "pen" },
				clientX: { value: 0 },
				clientY: { value: 0 },
			});

			dispatch(button, pointerDownEvent);

			fireTouch("touchstart", button, touchAt(button, 0, 0));
			await settle();

			expect(backdrop).not.toHaveAttribute("data-swiping");

			const prevented = fireTouch("touchmove", button, touchAt(button, 0, 10));

			expect(prevented).toBe(true);
		} finally {
			restore();
		}
	});

	it("prevents touchmove when a scrollable ancestor wraps the popup at the top", async () => {
		await render(DrawerViewportCase, {
			content: "content-body",
			rootProps: { swipeDirection: "down" },
			popupWrapperStyle: "overflow-y: auto; max-height: 40px",
			body: html(`<span data-testid="item">Scrollable content</span>`),
		});

		const scroll = page.getByTestId("popup-wrapper").element();
		const backdrop = page.getByTestId("backdrop").element();
		defineSize(scroll, { scrollHeight: 120, clientHeight: 40 });
		scroll.scrollTop = 0;

		const item = page.getByTestId("item").element();
		const restore = pointAt(() => item);

		try {
			fireTouch("touchstart", item, touchAt(item, 0, 0));

			const touchMove = createTouchEvent("touchmove", touchAt(item, 0, 10));
			item.dispatchEvent(touchMove);
			await settle();

			expect(touchMove.defaultPrevented).toBe(true);
			expect(backdrop).toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	it("starts a swipe away from the page scroll edge when the body is a scroll container", async () => {
		const htmlElement = document.documentElement;
		const { body } = document;
		const previousHtmlStyle = htmlElement.style.cssText;
		const previousBodyStyle = body.style.cssText;
		// A common reset that turns `body` into a real scroll container instead of letting its
		// overflow propagate to the viewport.
		htmlElement.style.cssText = "height: 100%; overflow-y: auto";
		body.style.cssText = "height: 100%; overflow-y: auto";
		onTestFinished(() => {
			htmlElement.style.cssText = previousHtmlStyle;
			body.style.cssText = previousBodyStyle;
		});

		await render(DrawerViewportCase, {
			content: "body",
			pageHeight: 5000,
			rootProps: { modal: false, swipeDirection: "down", snapPoints: [300, 100] },
			viewportStyle: "position: fixed; inset: 0; pointer-events: none",
			popupStyle:
				"position: absolute; left: 0; right: 0; bottom: 0; height: 300px; pointer-events: auto; " +
				"transform: translateY(calc(var(--drawer-snap-point-offset) + var(--drawer-swipe-movement-y)))",
			body: html(`<div data-testid="drag" style="height: 100px">Drag</div>`),
		});

		const popup = page.getByTestId("popup").element();
		const drag = page.getByTestId("drag").element();
		const backdrop = page.getByTestId("backdrop").element();

		await vi.waitFor(() =>
			expect(popup.style.getPropertyValue("--drawer-snap-point-offset")).toBe("0px"),
		);

		// At the top with a scrollable body: the precondition that made the up-swipe fail.
		expect(body.scrollTop).toBe(0);
		expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);

		const rect = drag.getBoundingClientRect();
		const clientX = rect.left + 20;
		const clientY = rect.top + 80;

		fireTouch("touchstart", drag, touchAt(drag, clientX, clientY));
		fireTouch("touchmove", drag, touchAt(drag, clientX, clientY - 30));

		await vi.waitFor(() => expect(backdrop).toHaveAttribute("data-swiping", ""));

		fireTouch("touchend", drag, liftAt(drag, clientX, clientY - 30));
	});

	describe("selection handles", () => {
		async function expectDragDoesNotSwipe() {
			const popup = page.getByTestId("popup").element();
			const backdrop = page.getByTestId("backdrop").element();
			const restore = pointAt(() => popup);
			try {
				fireTouch("touchstart", popup, touchAt(popup, 0, 0));

				expect(backdrop).not.toHaveAttribute("data-swiping");

				const dispatched = fireTouch("touchmove", popup, touchAt(popup, 0, 10));
				await settle();

				expect(dispatched).toBe(true);
				expect(backdrop).not.toHaveAttribute("data-swiping");
			} finally {
				restore();
			}
		}

		it("does not start swiping when adjusting input selection handles", async () => {
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: { swipeDirection: "down" },
				body: html(`<input data-testid="input" value="Selectable text" />`),
			});

			const input = page.getByTestId("input").element() as HTMLInputElement;
			input.focus();
			input.setSelectionRange(0, 5);

			await expectDragDoesNotSwipe();
		});

		it("does not start swiping when adjusting textarea selection handles", async () => {
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: { swipeDirection: "down" },
				body: html(`<textarea data-testid="textarea">Selectable text</textarea>`),
			});

			const textarea = page.getByTestId("textarea").element() as HTMLTextAreaElement;
			textarea.focus();
			textarea.setSelectionRange(0, 5);

			await expectDragDoesNotSwipe();
		});

		it("does not start swiping when adjusting contenteditable selection handles", async () => {
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: { swipeDirection: "down" },
				body: html(`<div contenteditable="true" data-testid="editable">Selectable text</div>`),
			});

			const editable = page.getByTestId("editable").element();
			const selection = window.getSelection()!;
			expect(editable.firstChild).toBeTruthy();
			onTestFinished(() => selection.removeAllRanges());

			editable.focus();
			const range = document.createRange();
			range.setStart(editable.firstChild!, 0);
			range.setEnd(editable.firstChild!, 5);
			selection.removeAllRanges();
			selection.addRange(range);

			await expectDragDoesNotSwipe();
		});

		it("does not start swiping when adjusting regular text selection handles", async () => {
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: { swipeDirection: "down" },
				body: html(`<span data-testid="text">Selectable text</span>`),
			});

			const text = page.getByTestId("text").element();
			const selection = window.getSelection()!;
			expect(text.firstChild).toBeTruthy();
			onTestFinished(() => selection.removeAllRanges());

			const range = document.createRange();
			range.setStart(text.firstChild!, 0);
			range.setEnd(text.firstChild!, 5);
			selection.removeAllRanges();
			selection.addRange(range);

			await expectDragDoesNotSwipe();
		});
	});
});

describe("Drawer.Viewport with scrolling content", () => {
	describe("scrolling content", () => {
		it("prevents touchmove at scroll top when swiping down on scrollable content", async () => {
			const onScrollTouchMove = vi.fn();
			await render(DrawerViewportCase, { content: "scroll-y", onScrollTouchMove });
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			scrollable(scroll, 0);
			fireTouch("touchstart", scroll, {
				touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
			});
			const dispatched = fireTouch("touchmove", scroll, {
				touches: [createTouch(scroll, { clientX: 0, clientY: 10 })],
			});
			expect(dispatched).toBe(false);
			expect(onScrollTouchMove).not.toHaveBeenCalled();
		});

		it("allows touchmove when scrolling down from scroll top", async () => {
			const onScrollTouchMove = vi.fn();
			await render(DrawerViewportCase, { content: "scroll-y", onScrollTouchMove });
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			scrollable(scroll, 0);
			fireTouch("touchstart", scroll, {
				touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
			});
			const dispatched = fireTouch("touchmove", scroll, {
				touches: [createTouch(scroll, { clientX: 0, clientY: -10 })],
			});
			expect(dispatched).toBe(true);
			expect(onScrollTouchMove).toHaveBeenCalledTimes(1);
		});

		it("prevents touchmove at scroll bottom when swiping up on scrollable content", async () => {
			await render(DrawerViewportCase, {
				content: "scroll-y",
				rootProps: { swipeDirection: "up" },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			scrollable(scroll, 80);
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, {
					touches: [createTouch(scroll, { clientX: 0, clientY: 20 })],
				});
				const touchMove = createTouchEvent("touchmove", {
					touches: [createTouch(scroll, { clientX: 0, clientY: 10 })],
				});
				scroll.dispatchEvent(touchMove);
				await settle();
				expect(touchMove.defaultPrevented).toBe(true);
				expect(page.getByTestId("backdrop").element() as HTMLElement).toHaveAttribute(
					"data-swiping",
				);
			} finally {
				restore();
			}
		});

		it("prevents touchmove when there is no scroll container", async () => {
			await render(DrawerViewportCase, { content: "content" });
			const popup = page.getByTestId("popup").element();
			const restore = pointAt(() => popup);
			try {
				fireTouch("touchstart", popup, {
					touches: [createTouch(popup, { clientX: 0, clientY: 0 })],
				});
				const touchMove = createTouchEvent("touchmove", {
					touches: [createTouch(popup, { clientX: 0, clientY: 10 })],
				});
				popup.dispatchEvent(touchMove);
				await settle();
				expect(touchMove.defaultPrevented).toBe(true);
				expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping");
			} finally {
				restore();
			}
		});

		it("dismisses from a top-edge scroll container with a touch swipe down", async () => {
			const onOpenChange = vi.fn();
			await render(DrawerViewportCase, { content: "scroll-y", onOpenChange });
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			scrollable(scroll, 0);
			Object.defineProperty(page.getByTestId("popup").element() as HTMLElement, "offsetHeight", {
				value: 200,
				configurable: true,
			});
			const restore = pointAt(() => scroll);
			try {
				fireTouch("touchstart", scroll, {
					touches: [createTouch(scroll, { clientX: 0, clientY: 0 })],
				});
				fireTouch("touchmove", scroll, {
					touches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
				});
				expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
				fireTouch("touchend", scroll, {
					changedTouches: [createTouch(scroll, { clientX: 0, clientY: 140 })],
				});
			} finally {
				restore();
			}
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "swipe" }),
			);
		});

		it("prevents page scrolling for a non-overflowing touch scroll container", async () => {
			await render(DrawerViewportCase, { content: "scroll-y" });
			const scroll = page.getByTestId("scroll").element();
			Object.defineProperties(scroll, {
				clientHeight: { configurable: true, value: 100 },
				scrollHeight: { configurable: true, value: 200, writable: true },
			});
			fireTouch("touchstart", scroll, {
				touches: [createTouch(scroll, { clientX: 0, clientY: 100 })],
			});
			Object.defineProperty(scroll, "scrollHeight", { configurable: true, value: 100 });
			const touchMove = createTouchEvent("touchmove", {
				touches: [createTouch(scroll, { clientX: 0, clientY: 80 })],
			});
			expect(scroll.dispatchEvent(touchMove)).toBe(false);
			await settle();
			expect(touchMove.defaultPrevented).toBe(true);
			const nonCancelable = createTouchEvent("touchmove", {
				touches: [createTouch(scroll, { clientX: 0, clientY: 60 })],
				cancelable: false,
			});
			expect(scroll.dispatchEvent(nonCancelable)).toBe(true);
			await settle();
		});
	});
});

describe("Drawer.Viewport and a text selection", () => {
	it("clears a selection whose endpoints are popup elements", async () => {
		await render(DrawerViewportCase, { content: "body", body: DRAWER_TEXT });

		const popup = page.getByTestId("popup").element();
		const removeAllRanges = vi.fn();
		const selectionSpy = vi.spyOn(document, "getSelection").mockReturnValue({
			anchorNode: popup,
			focusNode: popup,
			isCollapsed: false,
			removeAllRanges,
		} as unknown as Selection);
		const restore = pointAt(() => popup);

		try {
			dispatch(page.getByTestId("viewport").element(), "pointerdown", {
				...MOUSE,
				button: 0,
				buttons: 1,
				clientX: 0,
				clientY: 0,
			});
			expect(removeAllRanges).toHaveBeenCalledTimes(1);
		} finally {
			selectionSpy.mockRestore();
			restore();
		}
	});

	it("preserves an expanded touch selection whose focus endpoint is in the popup", async () => {
		await render(DrawerViewportCase, { content: "body", outsideText: true, body: DRAWER_TEXT });

		const popup = page.getByTestId("popup").element();
		const outside = page.getByTestId("outside-text").element();
		const selectionSpy = vi.spyOn(document, "getSelection").mockReturnValue({
			anchorNode: outside,
			focusNode: popup,
			isCollapsed: false,
			containsNode: () => false,
		} as unknown as Selection);
		const restore = pointAt(() => popup);

		try {
			fireTouch("touchstart", popup, touchAt(popup, 0, 100));
			fireTouch("touchmove", popup, touchAt(popup, 0, 140));

			expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		} finally {
			selectionSpy.mockRestore();
			restore();
		}
	});
});
