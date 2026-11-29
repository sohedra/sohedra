// Drawer.Viewport over time and in nested drawers: mixed-axis gestures, snap points from
// unattributed drags and nested drags, the resting progress, selections, compatibility touches and
// the state cleared before a descendant's first effects.

import { createRawSnippet } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { firePointer, createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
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

const MOUSE = { pointerId: 1, pointerType: "mouse" };
const DRAWER_TEXT = html(`<span>Drawer</span>`);

describe("Drawer.Viewport", () => {
	it.each(["HTML scroller", "SVG scroller", "axis ignore marker"] as const)(
		"expands a collapsed sheet when the first move from a %s leaves the popup",
		async (kind) => {
			const onSnapPointChange = vi.fn();
			const markup = {
				"HTML scroller": `<div data-testid="scroll" style="overflow-x: auto"><div data-testid="target">Swipe here</div></div>`,
				"SVG scroller": `<div data-testid="scroll" style="overflow-x: auto"><svg><rect data-testid="target" width="120" height="40" /></svg></div>`,
				"axis ignore marker": `<div data-testid="scroll" data-sohedra-swipe-ignore="x"><div data-testid="target">Swipe here</div></div>`,
			}[kind];
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: {
					swipeDirection: "down",
					snapPoints: ["100px", "200px"],
					defaultSnapPoint: "100px",
					onSnapPointChange,
				},
				viewportStyle: "height: 400px",
				popupStyle: "height: 200px; box-sizing: border-box",
				body: html(markup),
			});

			const popup = page.getByTestId("popup").element();
			const backdrop = page.getByTestId("backdrop").element();
			const viewport = page.getByTestId("viewport").element();
			const scroll = page.getByTestId("scroll").element();
			const target = page.getByTestId("target").element();
			if (kind !== "axis ignore marker") {
				defineSize(scroll, { scrollWidth: 120, clientWidth: 40 });
			}

			await vi.waitFor(() =>
				expect(popup.style.getPropertyValue("--drawer-snap-point-offset")).toBe("100px"),
			);

			// The popup starts at y=300. Touch events keep their original target after leaving it.
			const restore = pointAt((_x, y) => (y >= 300 ? target : viewport));

			try {
				fireTouch("touchstart", target, touchAt(target, 100, 305));
				expect(backdrop).not.toHaveAttribute("data-swiping");

				fireTouch("touchmove", target, touchAt(target, 100, 275));
				expect(backdrop).toHaveAttribute("data-swiping");

				fireTouch("touchmove", target, touchAt(target, 100, 125));
				expect(
					Number.parseFloat(popup.style.getPropertyValue("--drawer-swipe-movement-y")),
				).toBeLessThan(0);

				fireTouch("touchend", target, liftAt(target, 100, 125));
				await settle();

				expect(onSnapPointChange).toHaveBeenCalledWith(
					"200px",
					expect.objectContaining({ reason: "swipe" }),
				);

				// The next touch starts and stays outside; it must not inherit the previous eligibility.
				onSnapPointChange.mockClear();
				fireTouch("touchstart", viewport, touchAt(viewport, 100, 275));
				fireTouch("touchmove", viewport, touchAt(viewport, 100, 125));
				expect(backdrop).not.toHaveAttribute("data-swiping");
				fireTouch("touchend", viewport, liftAt(viewport, 100, 125));
				await settle();
				expect(onSnapPointChange).not.toHaveBeenCalled();
			} finally {
				restore();
			}
		},
	);

	it("does not hijack cross-axis gestures from mixed-axis scroll containers", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			rootProps: { swipeDirection: "down" },
			body: html(`
				<div data-testid="scroll" style="overflow: auto; width: 40px; height: 40px">
					<div style="width: 120px; height: 120px">Scrollable content</div>
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element();
		const backdrop = page.getByTestId("backdrop").element();
		defineSize(scroll, { scrollHeight: 120, clientHeight: 40, scrollWidth: 120, clientWidth: 40 });
		scroll.scrollTop = 0;
		scroll.scrollLeft = 40;

		const restore = pointAt(() => scroll);

		try {
			fireTouch("touchstart", scroll, touchAt(scroll, 40, 0));
			fireTouch("touchmove", scroll, touchAt(scroll, 10, 20));
			await settle();

			expect(backdrop).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	const VERTICAL_SCROLL = `<div data-testid="scroll" style="overflow-y: auto; height: 40px"><div style="height: 120px">Scrollable content</div></div>`;
	const HORIZONTAL_SCROLL = `<div data-testid="scroll" style="overflow-x: auto; width: 40px"><div style="width: 120px; height: 40px">Scrollable content</div></div>`;

	it.each([
		["vertical", "left", "vertical", VERTICAL_SCROLL, [0, 20]],
		["horizontal", "down", "horizontal", HORIZONTAL_SCROLL, [20, 0]],
		["horizontal", "up", "horizontal", HORIZONTAL_SCROLL, [20, 0]],
	] as const)(
		"does not block %s scrolling in %s drawers when only %s overflow exists",
		async (_axis, swipeDirection, _overflow, markup, start) => {
			await render(DrawerViewportCase, {
				content: "body",
				rootProps: { swipeDirection },
				body: html(markup),
			});

			const scroll = page.getByTestId("scroll").element();
			const backdrop = page.getByTestId("backdrop").element();

			fireTouch("touchstart", scroll, touchAt(scroll, start[0], start[1]));
			const dispatched = fireTouch("touchmove", scroll, touchAt(scroll, 0, 0));
			await settle();

			expect(dispatched).toBe(true);
			expect(backdrop).not.toHaveAttribute("data-swiping");
		},
	);

	it("navigates snap points from a drag that was never attributed to the swipe axis", async () => {
		const onOpenChange = vi.fn();
		const onSnapPointChange = vi.fn();
		await render(DrawerViewportCase, {
			content: "body",
			onOpenChange,
			rootProps: { onSnapPointChange, snapPoints: ["100px", "200px"], swipeDirection: "down" },
			viewportStyle: "height: 400px",
			popupStyle: "height: 300px; box-sizing: border-box",
			body: DRAWER_TEXT,
		});

		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		const restore = pointAt(() => popup);

		try {
			// A sustained diagonal drag: |deltaX| stays above |deltaY| on every move, so no direction
			// is attributed, while the vertical component drags the sheet 150px up.
			dispatch(viewport, "pointerdown", {
				...MOUSE,
				button: 0,
				buttons: 1,
				clientX: 300,
				clientY: 300,
			});
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 280, clientY: 290 });
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 200, clientY: 220 });
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 140, clientY: 150 });
			dispatch(viewport, "pointerup", { ...MOUSE, clientX: 140, clientY: 150 });
			await settle();
		} finally {
			restore();
		}

		expect(onSnapPointChange).toHaveBeenCalledWith("200px", expect.anything());
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(popup).not.toHaveAttribute("data-ending-style");
	});

	describe("nested snap point drags", () => {
		async function renderNested() {
			await render(DrawerViewportCase, {
				content: "nested",
				rootProps: { swipeDirection: "down" },
				childRootProps: { snapPoints: ["100px", "200px"], swipeDirection: "down" },
				childViewportStyle: "height: 400px",
				childPopupStyle: "height: 300px; box-sizing: border-box",
			});
			return {
				parentPopup: page.getByTestId("popup").element(),
				childPopup: page.getByTestId("child-popup").element(),
				childViewport: page.getByTestId("child-viewport").element(),
			};
		}

		it("clears nested swipe state after an unattributed snap point gesture", async () => {
			const { parentPopup, childPopup, childViewport } = await renderNested();
			const restore = pointAt(() => childPopup);

			try {
				dispatch(childViewport, "pointerdown", {
					...MOUSE,
					button: 0,
					buttons: 1,
					clientX: 100,
					clientY: 10,
				});
				dispatch(childViewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 120, clientY: 12 });
				dispatch(childViewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 200, clientY: 30 });
				await settle();

				expect(parentPopup).toHaveAttribute("data-nested-drawer-swiping", "");
				expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).not.toBe("0");

				dispatch(childViewport, "pointerup", { ...MOUSE, clientX: 200, clientY: 30 });
				await settle();

				expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
				expect(parentPopup).not.toHaveAttribute("data-nested-drawer-swiping");
			} finally {
				restore();
			}
		});

		it("clears nested swipe state after an attributed drag settles on a snap point", async () => {
			const { parentPopup, childPopup, childViewport } = await renderNested();
			const restore = pointAt(() => childPopup);

			try {
				// A straight-down drag (attributed) ending in a slight upward reversal: the release
				// resolves through the slow fallback velocity and settles back on the snap point.
				const init = { ...MOUSE, buttons: 1, clientX: 100 };
				firePointer(childViewport, "pointerdown", {
					...init,
					button: 0,
					clientY: 10,
					timeStamp: 1000,
				});
				firePointer(childViewport, "pointermove", { ...init, clientY: 24, timeStamp: 1050 });
				firePointer(childViewport, "pointermove", { ...init, clientY: 48, timeStamp: 1150 });
				await settle();

				expect(parentPopup).toHaveAttribute("data-nested-drawer-swiping", "");
				expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).not.toBe("0");

				firePointer(childViewport, "pointermove", { ...init, clientY: 44, timeStamp: 1250 });
				firePointer(childViewport, "pointerup", {
					...init,
					buttons: 0,
					clientY: 44,
					timeStamp: 1600,
				});
				await settle();

				expect(childPopup).not.toHaveAttribute("data-ending-style");
				expect(childPopup).not.toHaveAttribute("data-swipe-dismiss");
				expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
				expect(parentPopup).not.toHaveAttribute("data-nested-drawer-swiping");
			} finally {
				restore();
			}
		});
	});

	it("keeps the resting snap point progress when a press never starts a swipe", async () => {
		await render(DrawerViewportCase, {
			content: "content",
			rootProps: { snapPoints: ["100px", "200px"], swipeDirection: "down" },
			viewportStyle: "height: 400px",
			popupStyle: "height: 300px; box-sizing: border-box",
		});

		const backdrop = page.getByTestId("backdrop").element();
		const content = page.getByTestId("content").element();
		const restore = pointAt(() => content);

		expect(backdrop.style.getPropertyValue("--drawer-swipe-progress")).toBe("1");

		try {
			// A press inside Drawer.Content never starts a swipe, but it still reaches the release.
			dispatch(content, "pointerdown", {
				...MOUSE,
				button: 0,
				buttons: 1,
				clientX: 100,
				clientY: 100,
			});
			dispatch(content, "pointerup", { ...MOUSE, clientX: 100, clientY: 100 });
			await settle();
		} finally {
			restore();
		}

		expect(backdrop.style.getPropertyValue("--drawer-swipe-progress")).toBe("1");
	});

	it("does not resolve snap points before the popup has a measurable height", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, {
			content: "body",
			onOpenChange,
			rootProps: { snapPoints: ["100px", "200px"], swipeDirection: "down" },
			popupStyle: "height: 0px",
			body: DRAWER_TEXT,
		});

		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		const restore = pointAt(() => popup);

		try {
			dispatch(viewport, "pointerdown", {
				...MOUSE,
				button: 0,
				buttons: 1,
				clientX: 0,
				clientY: 0,
			});
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 0, clientY: 1 });
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 0, clientY: 40 });
			dispatch(viewport, "pointerup", { ...MOUSE, clientX: 0, clientY: 40 });
			await settle();
		} finally {
			restore();
		}

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("ignores swipe input until a popup is mounted", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, { showPopup: false, onOpenChange });

		const viewport = page.getByTestId("viewport").element();
		const restore = pointAt(() => viewport);

		try {
			dispatch(viewport, "pointerdown", {
				...MOUSE,
				button: 0,
				buttons: 1,
				clientX: 0,
				clientY: 0,
			});
			dispatch(viewport, "pointermove", { ...MOUSE, buttons: 1, clientX: 0, clientY: 100 });
			dispatch(viewport, "pointerup", { ...MOUSE, clientX: 0, clientY: 100 });
			await settle();
		} finally {
			restore();
		}

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("falls back to the viewport when a touch event has no element target", async () => {
		await render(DrawerViewportCase, { content: "body", body: DRAWER_TEXT });

		const popup = page.getByTestId("popup").element();
		const viewport = page.getByTestId("viewport").element();
		const restore = pointAt(() => popup);
		const touchStart = createTouchEvent("touchstart", touchAt(popup, 0, 100));
		// Svelte's event delegation finds the handlers through `composedPath` (React's walks from
		// `target`), so the path is `[window]` only for the Viewport's own handler.
		const composedPath = touchStart.composedPath.bind(touchStart);
		let windowPaths = 0;
		touchStart.composedPath = () => {
			if (touchStart.currentTarget !== viewport) {
				return composedPath();
			}
			windowPaths += 1;
			return [window];
		};

		try {
			popup.dispatchEvent(touchStart);
			await settle();
			// The adaptation took effect: the Viewport's handler saw no element target.
			expect(windowPaths).toBeGreaterThan(0);
			fireTouch("touchmove", popup, touchAt(popup, 0, 140));
			expect(page.getByTestId("backdrop").element()).toHaveAttribute("data-swiping", "");
		} finally {
			restore();
		}
	});

	it("ignores compatibility touch pointer gestures with real displacement", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, { content: "body", onOpenChange, body: DRAWER_TEXT });

		const viewport = page.getByTestId("viewport").element();
		const popup = page.getByTestId("popup").element();
		const restore = pointAt(() => popup);
		const pointerEvents = [
			["pointerdown", 0, 1],
			["pointermove", 1, 1],
			["pointermove", 100, 1],
			["pointerup", 100, 0],
			["pointercancel", 100, 0],
		] as const;

		try {
			for (const [type, clientY, buttons] of pointerEvents) {
				const event = new Event(type, { bubbles: true, cancelable: true });
				Object.defineProperties(event, {
					pointerType: { value: "touch" },
					pointerId: { value: 1 },
					button: { value: 0 },
					buttons: { value: buttons },
					clientX: { value: 0 },
					clientY: { value: clientY },
				});
				viewport.dispatchEvent(event);
			}
			await settle();
		} finally {
			restore();
		}

		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("publishes resting snap progress before descendant layout effects", async () => {
		const rootProps = { modal: false, snapPoints: ["100px", "200px"], snapPoint: "100px" };
		const screen = await render(DrawerViewportCase, {
			content: "body",
			rootProps,
			viewportStyle: "height: 200px",
			popupStyle: "height: 200px; box-sizing: border-box",
			body: DRAWER_TEXT,
		});
		const backdrop = page.getByTestId("backdrop").element();

		await screen.rerender({ rootProps: { ...rootProps, snapPoint: "200px" } });
		expect(backdrop.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
	});

	it("clears kept-mounted swipe state before descendant layout effects on reopen", async () => {
		const screen = await render(DrawerViewportCase, {
			open: false,
			keepMounted: true,
			content: "body",
			rootProps: { modal: false },
			body: DRAWER_TEXT,
		});
		const popup = page.getByTestId("popup").element();
		popup.style.setProperty("--drawer-swipe-movement-y", "50px");
		popup.setAttribute("data-swipe-dismiss", "");

		await screen.rerender({ open: true });
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
		expect(popup).not.toHaveAttribute("data-swipe-dismiss");
	});

	it("clears nested progress before descendant layout effects when the child closes", async () => {
		const screen = await render(DrawerViewportCase, {
			content: "nested",
			rootProps: { modal: false },
			childRootProps: { modal: false },
			childKeepMounted: true,
			nestedProgressControl: true,
		});

		await userEvent.click(
			page.getByRole("button", { name: "Set nested progress", exact: true }).element(),
		);
		const parentPopup = page.getByTestId("popup").element();
		expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).toBe("0.5");

		await screen.rerender({ childOpen: false });
		expect(parentPopup.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
	});

	it("clears provider and backdrop swipe state during layout teardown", async () => {
		const screen = await render(DrawerViewportCase, {
			provider: true,
			providerControls: true,
			content: "body",
			rootProps: { modal: false },
			body: DRAWER_TEXT,
		});

		await userEvent.click(
			page.getByRole("button", { name: "Set visual state", exact: true }).element(),
		);
		const indent = page.getByTestId("indent").element();
		const backdrop = page.getByTestId("backdrop").element();
		backdrop.setAttribute("data-swiping", "");
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0.5");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("120px");

		await screen.rerender({ showViewport: false });
		expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
		expect(backdrop).not.toHaveAttribute("data-swiping");
	});

	it("does not claim a stationary touch in overflowing content", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			body: html(`
				<div data-testid="scroll" style="height: 100px; overflow-y: auto">
					<div style="height: 300px"></div>
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element();
		defineSize(scroll, { clientHeight: 100, scrollHeight: 300 });
		fireTouch("touchstart", scroll, touchAt(scroll, 0, 100));
		const touchMove = createTouchEvent("touchmove", touchAt(scroll, 0, 100));

		expect(scroll.dispatchEvent(touchMove)).toBe(true);
		await settle();
		expect(touchMove.defaultPrevented).toBe(false);
	});
});
