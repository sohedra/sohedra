// Drawer.Viewport: its touchmove listener, text selection, which touches and drags start a swipe,
// nested drawers, scrolling content along and across the axis, and the progress it publishes.

import type { Component } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import type { DrawerViewportState } from "#lib/components/drawer/drawer-types.js";
import { Drawer } from "#lib/components/drawer/index.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import DrawerViewportCase from "./fixtures/drawer-viewport-case.svelte";
import DrawerWrapperPortal from "./fixtures/drawer-wrapper-portal.svelte";

const MOUSE = { button: 0, buttons: 1, pointerId: 1, pointerType: "mouse" };

function pointAt(element: Element) {
	const original = document.elementFromPoint;
	document.elementFromPoint = () => element;
	return () => {
		document.elementFromPoint = original;
	};
}

function selectText(node: Node, end: number) {
	const selection = window.getSelection()!;
	const range = document.createRange();
	range.setStart(node, 0);
	range.setEnd(node, end);
	selection.removeAllRanges();
	selection.addRange(range);
	return selection;
}

function scrollable(element: HTMLElement, scrollTop: number) {
	Object.defineProperty(element, "scrollHeight", { value: 120, configurable: true });
	Object.defineProperty(element, "clientHeight", { value: 40, configurable: true });
	element.scrollTop = scrollTop;
}

/** The drawer entry, where the server finds each part. */
const DRAWER = new URL("../../../src/components/drawer/index.ts", import.meta.url).href;

/**
 * Drawer.Viewport as the conformance suite sees it: in a Portal before a Popup, in a non-modal Root whose `open` the state props set. The Portal
 * renders after mount only, so the server leaves it out.
 */
const viewportSetup: ConformanceSetup<DrawerViewportState> = {
	part: Drawer.Viewport as Component<Record<string, unknown>>,
	wrapper: DrawerWrapperPortal as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DRAWER, name: "Drawer.Viewport" },
		wrapper: {
			url: new URL("./fixtures/drawer-wrapper-portal.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	clientOnly: true,
	axe: {
		disable: {
			"aria-dialog-name":
				"the wrapper renders the popup without a Title (and gives it no name); drawer.a11y names it",
		},
	},
};

describeConformance("Drawer.Viewport", () => viewportSetup);

describe("Drawer.Viewport", () => {
	it("registers the non-passive document touchmove listener only while open", async () => {
		const active = new Set<EventListenerOrEventListenerObject>();
		const add = vi.spyOn(document, "addEventListener");
		add.mockImplementation(function (this: Document, type, listener, options) {
			if (type === "touchmove" && typeof options === "object" && options.passive === false) {
				active.add(listener!);
			}
			return EventTarget.prototype.addEventListener.call(this, type, listener, options);
		});
		const remove = vi.spyOn(document, "removeEventListener");
		remove.mockImplementation(function (this: Document, type, listener, options) {
			if (type === "touchmove") {
				active.delete(listener!);
			}
			return EventTarget.prototype.removeEventListener.call(this, type, listener, options);
		});
		try {
			const screen = await render(DrawerViewportCase, { open: false, keepMounted: true });
			expect(active.size).toBe(0);
			await screen.rerender({ open: true });
			expect(active.size).toBe(1);
			await screen.rerender({ open: false });
			expect(active.size).toBe(0);
		} finally {
			add.mockRestore();
			remove.mockRestore();
		}
	});

	describe("text selection", () => {
		it("clears text selection on swipe start", async () => {
			await render(DrawerViewportCase);
			const selection = selectText(page.getByTestId("text").element().firstChild!, 5);
			expect(selection.isCollapsed).toBe(false);
			const restore = pointAt(page.getByTestId("popup").element());
			try {
				dispatch(page.getByTestId("viewport").element(), "pointerdown", {
					...MOUSE,
					clientX: 0,
					clientY: 0,
				});
			} finally {
				restore();
			}
			expect(selection.rangeCount).toBe(0);
		});

		it("preserves text selection outside the popup when a swipe starts", async () => {
			await render(DrawerViewportCase, { outsideText: true });
			const selection = selectText(page.getByTestId("outside-text").element().firstChild!, 7);
			const restore = pointAt(page.getByTestId("popup").element());
			try {
				dispatch(page.getByTestId("viewport").element(), "pointerdown", {
					...MOUSE,
					clientX: 0,
					clientY: 0,
				});
			} finally {
				restore();
			}
			expect(selection.rangeCount).toBe(1);
			expect(selection.toString()).toBe("Outside");
		});

		it("does not clear text selection on touch swipe start", async () => {
			await render(DrawerViewportCase);
			const selection = selectText(page.getByTestId("text").element().firstChild!, 5);
			const viewport = page.getByTestId("viewport").element();
			const restore = pointAt(page.getByTestId("popup").element());
			try {
				fireTouch("touchstart", viewport, {
					touches: [createTouch(viewport, { clientX: 0, clientY: 0 })],
				});
			} finally {
				restore();
			}
			expect(selection.rangeCount).toBe(1);
		});
	});

	it("starts touch swipes from interactive elements", async () => {
		await render(DrawerViewportCase, { content: "button" });
		const button = page.getByTestId("button").element();
		const restore = pointAt(button);
		try {
			fireTouch("touchstart", button, {
				touches: [createTouch(button, { clientX: 0, clientY: 0 })],
			});
			expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
		} finally {
			restore();
		}
	});

	it("clears the backdrop data-swiping attribute when the drawer unmounts mid-swipe", async () => {
		const { unmount } = await render(DrawerViewportCase, { content: "button" });
		const button = page.getByTestId("button").element();
		const backdrop = page.getByTestId("backdrop").element();
		const restore = pointAt(button);
		try {
			fireTouch("touchstart", button, {
				touches: [createTouch(button, { clientX: 0, clientY: 0 })],
			});
			expect(backdrop).toHaveAttribute("data-swiping", "");
		} finally {
			restore();
		}
		await unmount();
		await settle();
		// The detached node keeps its attributes: the cleanup removed it.
		expect(backdrop).not.toHaveAttribute("data-swiping");
	});

	it("does not start touch swipes from elements with data-sohedra-swipe-ignore", async () => {
		await render(DrawerViewportCase, { content: "swipe-ignore" });
		const button = page.getByTestId("button").element();
		const restore = pointAt(button);
		try {
			fireTouch("touchstart", button, {
				touches: [createTouch(button, { clientX: 0, clientY: 0 })],
			});
			fireTouch("touchmove", button, {
				touches: [createTouch(button, { clientX: 0, clientY: 40 })],
			});
			expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	it("hands a touch along a cross-axis swipe-ignore value to the arbitration", async () => {
		// `x` on a down drawer: the element owns horizontal drags; a vertical drag still swipes.
		await render(DrawerViewportCase, { content: "swipe-ignore", ignoreValue: "x" });
		const button = page.getByTestId("button").element();
		const restore = pointAt(button);
		try {
			fireTouch("touchstart", button, {
				touches: [createTouch(button, { clientX: 100, clientY: 100 })],
			});
			fireTouch("touchmove", button, {
				touches: [createTouch(button, { clientX: 100, clientY: 120 })],
			});
			expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
		} finally {
			restore();
		}
	});

	it("does not start non-touch swipes from Drawer.Content", async () => {
		await render(DrawerViewportCase, { content: "content" });
		const restore = pointAt(page.getByTestId("content").element());
		try {
			dispatch(page.getByTestId("viewport").element(), "pointerdown", {
				...MOUSE,
				clientX: 0,
				clientY: 0,
			});
			dispatch(page.getByTestId("viewport").element(), "pointermove", {
				...MOUSE,
				clientX: 0,
				clientY: 20,
			});
			expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	describe("nested drawers", () => {
		async function startNestedSwipe() {
			await render(DrawerViewportCase, { content: "nested" });
			const childPopup = page.getByTestId("child-popup").element();
			Object.defineProperty(childPopup, "offsetHeight", { value: 200, configurable: true });
			const button = page.getByTestId("child-button").element();
			const restore = pointAt(childPopup);
			fireTouch("touchstart", button, {
				touches: [createTouch(button, { clientX: 0, clientY: 0 })],
			});
			return { button, restore, parentPopup: page.getByTestId("popup").element() };
		}

		it("does not mark nested drawers as swiping until movement passes the threshold", async () => {
			const { button, restore, parentPopup } = await startNestedSwipe();
			try {
				expect(page.getByTestId("viewport").element()).not.toHaveAttribute(
					"data-nested-dialog-open",
				);
				expect(page.getByTestId("child-viewport").element()).not.toHaveAttribute(
					"data-nested-dialog-open",
				);
				expect(parentPopup).not.toHaveAttribute("data-nested-drawer-swiping");
				fireTouch("touchmove", button, {
					touches: [createTouch(button, { clientX: 0, clientY: 5 })],
				});
				fireTouch("touchmove", button, {
					touches: [createTouch(button, { clientX: 0, clientY: 20 })],
				});
				await vi.waitFor(() =>
					expect(parentPopup).toHaveAttribute("data-nested-drawer-swiping", ""),
				);
			} finally {
				restore();
			}
		});

		it("clears nested swiping when a nested drawer swipe is reversed before release", async () => {
			const { button, restore, parentPopup } = await startNestedSwipe();
			try {
				fireTouch("touchmove", button, {
					touches: [createTouch(button, { clientX: 0, clientY: 5 })],
				});
				fireTouch("touchmove", button, {
					touches: [createTouch(button, { clientX: 0, clientY: 20 })],
				});
				await vi.waitFor(() =>
					expect(parentPopup).toHaveAttribute("data-nested-drawer-swiping", ""),
				);
				fireTouch("touchmove", button, {
					touches: [createTouch(button, { clientX: 0, clientY: 0 })],
				});
				await vi.waitFor(() =>
					expect(parentPopup).not.toHaveAttribute("data-nested-drawer-swiping"),
				);
				expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
			} finally {
				restore();
			}
		});
	});

	describe("cross-axis scrolling content", () => {
		async function renderCrossAxis() {
			await render(DrawerViewportCase, {
				content: "scroll-y",
				rootProps: { swipeDirection: "right" },
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			scrollable(scroll, 0);
			const restore = pointAt(scroll);
			fireTouch("touchstart", scroll, {
				touches: [createTouch(scroll, { clientX: 100, clientY: 100 })],
			});
			return { scroll, restore };
		}

		it("does not prevent a sub-slop first touchmove over cross-axis scrollable content", async () => {
			const { scroll, restore } = await renderCrossAxis();
			try {
				expect(
					fireTouch("touchmove", scroll, {
						touches: [createTouch(scroll, { clientX: 100, clientY: 97 })],
					}),
				).toBe(true);
				expect(
					fireTouch("touchmove", scroll, {
						touches: [createTouch(scroll, { clientX: 100, clientY: 60 })],
					}),
				).toBe(true);
			} finally {
				restore();
			}
		});

		it("claims the gesture once the drawer axis passes the slop over cross-axis scrollable content", async () => {
			const { scroll, restore } = await renderCrossAxis();
			try {
				expect(
					fireTouch("touchmove", scroll, {
						touches: [createTouch(scroll, { clientX: 103, clientY: 101 })],
					}),
				).toBe(true);
				expect(
					fireTouch("touchmove", scroll, {
						touches: [createTouch(scroll, { clientX: 112, clientY: 101 })],
					}),
				).toBe(false);
			} finally {
				restore();
			}
		});

		it("yields the gesture when the browser commits to a native cross-axis scroll", async () => {
			const { scroll, restore } = await renderCrossAxis();
			try {
				fireTouch("touchmove", scroll, {
					touches: [createTouch(scroll, { clientX: 100, clientY: 97 })],
				});
				fireTouch("touchmove", scroll, {
					touches: [createTouch(scroll, { clientX: 100, clientY: 96 })],
					cancelable: false,
				});
				expect(
					fireTouch("touchmove", scroll, {
						touches: [createTouch(scroll, { clientX: 140, clientY: 96 })],
					}),
				).toBe(true);
			} finally {
				restore();
			}
		});
	});

	it("does not block touchmove on native range inputs", async () => {
		await render(DrawerViewportCase, { content: "range" });
		const range = page.getByTestId("range").element() as HTMLElement;
		fireTouch("touchstart", range, { touches: [createTouch(range, { clientX: 0, clientY: 0 })] });
		expect(
			fireTouch("touchmove", range, { touches: [createTouch(range, { clientX: 20, clientY: 0 })] }),
		).toBe(true);
		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
	});

	it("allows touch gestures on a portaled combobox popup without starting drawer swipe", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, { content: "combobox", onOpenChange });
		const listbox = await page.getByRole("listbox").findElement();
		await vi.waitFor(() => expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight));
		const restore = pointAt(listbox);

		try {
			const rect = listbox.getBoundingClientRect();
			const clientX = rect.left + rect.width / 2;
			// Dispatched: no real input touches. A finger drags up the list, as the original's
			// user-event `TouchA` pointer does.
			const touch = { pointerId: 1, pointerType: "touch", isPrimary: true, clientX };
			dispatch(listbox, "pointerdown", {
				...touch,
				button: 0,
				buttons: 1,
				clientY: rect.bottom - 8,
			});
			dispatch(listbox, "pointermove", {
				...touch,
				buttons: 1,
				clientY: rect.top + rect.height / 2,
			});
			dispatch(listbox, "pointermove", { ...touch, buttons: 1, clientY: rect.top + 8 });
			dispatch(listbox, "pointerup", { ...touch, button: 0, clientY: rect.top + 8 });
			await settle();

			expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
			expect(onOpenChange).not.toHaveBeenCalled();
			expect(listbox).toBeVisible();
		} finally {
			restore();
		}
	});

	it("does not block touchmove on slider thumb range inputs", async () => {
		await render(DrawerViewportCase, { content: "slider", rootProps: { swipeDirection: "down" } });
		const sliderInput = page.getByRole("slider").element();
		fireTouch("touchstart", sliderInput, {
			touches: [createTouch(sliderInput, { clientX: 0, clientY: 0 })],
		});
		const dispatched = fireTouch("touchmove", sliderInput, {
			touches: [createTouch(sliderInput, { clientX: 20, clientY: 0 })],
		});
		await settle();

		expect(dispatched).toBe(true);
		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
	});

	it("leaves pinch-zoom touchmove to the browser", async () => {
		await render(DrawerViewportCase, { content: "content" });
		const popup = page.getByTestId("popup").element();
		fireTouch("touchstart", popup, { touches: [createTouch(popup, { clientX: 0, clientY: 100 })] });
		const touchMove = createTouchEvent("touchmove", {
			touches: [
				createTouch(popup, { clientX: 0, clientY: 80 }),
				createTouch(popup, { clientX: 20, clientY: 80 }, 2),
			],
		});
		expect(popup.dispatchEvent(touchMove)).toBe(true);
		await settle();
		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
	});

	it("ignores touchstart when there is no active touch", async () => {
		await render(DrawerViewportCase);
		fireTouch("touchstart", page.getByTestId("viewport").element(), { touches: [] });
		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
	});

	describe("pointer drags", () => {
		async function startDrag() {
			await render(DrawerViewportCase, { content: "button" });
			const viewport = page.getByTestId("viewport").element();
			const restore = pointAt(page.getByTestId("popup").element());
			dispatch(viewport, "pointerdown", { ...MOUSE, clientX: 0, clientY: 0 });
			dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 8 });
			return { viewport, restore, backdrop: page.getByTestId("backdrop").element() };
		}

		it("toggles data-swiping on the backdrop while swiping", async () => {
			const { viewport, restore, backdrop } = await startDrag();
			try {
				expect(backdrop).toHaveAttribute("data-swiping", "");
				dispatch(viewport, "pointerup", { ...MOUSE, buttons: 0, clientX: 0, clientY: 8 });
				expect(backdrop).not.toHaveAttribute("data-swiping");
			} finally {
				restore();
			}
		});

		it("cancels pointer drags and ignores compatibility touch pointer cancellation", async () => {
			const { viewport, restore, backdrop } = await startDrag();
			try {
				dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 20 });
				expect(backdrop).toHaveAttribute("data-swiping", "");
				dispatch(viewport, "pointercancel", { ...MOUSE, clientX: 0, clientY: 20 });
				expect(backdrop).not.toHaveAttribute("data-swiping");
				dispatch(viewport, "pointerdown", { pointerId: 2, pointerType: "touch" });
				dispatch(viewport, "pointercancel", { pointerId: 2, pointerType: "touch" });
				expect(backdrop).not.toHaveAttribute("data-swiping");
			} finally {
				restore();
			}
		});

		it("ends swipe drag when the primary mouse button is released mid-gesture", async () => {
			const { viewport, restore, backdrop } = await startDrag();
			try {
				expect(backdrop).toHaveAttribute("data-swiping", "");
				// A right click takes over: the primary button is no longer pressed.
				dispatch(viewport, "pointermove", { ...MOUSE, buttons: 2, clientX: 0, clientY: 12 });
				expect(backdrop).not.toHaveAttribute("data-swiping");
				dispatch(viewport, "pointermove", { ...MOUSE, buttons: 0, clientX: 0, clientY: 30 });
				expect(backdrop).not.toHaveAttribute("data-swiping");
			} finally {
				restore();
			}
		});
	});

	it("does not start pointer swipes while a closed drawer remains mounted", async () => {
		await render(DrawerViewportCase, { open: false, keepMounted: true });
		const restore = pointAt(page.getByTestId("popup").element());
		try {
			const viewport = page.getByTestId("viewport").element();
			dispatch(viewport, "pointerdown", { ...MOUSE, clientX: 0, clientY: 0 });
			dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 40 });
			expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	it("publishes and clears swipe progress through Drawer.Provider", async () => {
		await render(DrawerViewportCase, { provider: true, popupStyle: "height: 100px" });
		const viewport = page.getByTestId("viewport").element();
		const indent = page.getByTestId("indent").element();
		const restore = pointAt(page.getByTestId("popup").element());
		try {
			dispatch(viewport, "pointerdown", { ...MOUSE, clientX: 0, clientY: 0 });
			dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 1 });
			dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 40 });
			expect(
				Number.parseFloat(indent.style.getPropertyValue("--drawer-swipe-progress")),
			).toBeCloseTo(0.39);
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("100px");
			dispatch(viewport, "pointermove", { ...MOUSE, clientX: 0, clientY: 0 });
			expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
		} finally {
			restore();
		}
	});
});
