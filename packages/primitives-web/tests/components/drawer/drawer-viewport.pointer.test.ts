// Which presses on Drawer.Viewport start a swipe: touch and mouse on SVG content, clicks on plain
// elements, the swipe-ignore axis values, a scrollable descendant when the body scrolls, the drag
// transform while swiping, and presses whose default was prevented.

import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { createTouch, fireTouch } from "../../kit/kit-swipe.js";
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

const SVG_IN_SCROLL = html(`
	<div data-testid="scroll" style="overflow-y: auto; max-height: 40px">
		<svg width="20" height="20"><rect data-testid="rect" width="20" height="20" /></svg>
		<div style="height: 120px"></div>
	</div>
`);

function pointAtElement(element: Element) {
	const original = document.elementFromPoint;
	document.elementFromPoint = () => element;
	onTestFinished(() => {
		document.elementFromPoint = original;
	});
}

describe("Drawer.Viewport", () => {
	it("uses the event target for non-keyboard touch scroll arbitration", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			rootProps: { swipeDirection: "down" },
			body: html(`
				<div>
					<div data-testid="scroll" style="overflow-y: auto; max-height: 40px">
						<button type="button" data-testid="button">Action</button>
						<div style="height: 120px"></div>
					</div>
					<div data-testid="other-scroll" style="overflow-y: auto; max-height: 40px">
						<div style="height: 120px"></div>
					</div>
				</div>
			`),
		});

		const button = page.getByTestId("button").element();
		const scroll = page.getByTestId("scroll").element();
		const otherScroll = page.getByTestId("other-scroll").element();
		const backdrop = page.getByTestId("backdrop").element();

		defineSize(scroll, { scrollHeight: 160, clientHeight: 40 });
		scroll.scrollTop = 0;
		defineSize(otherScroll, { scrollHeight: 160, clientHeight: 40 });
		otherScroll.scrollTop = 40;

		let hitTestCount = 0;
		const restore = pointAt(() => {
			hitTestCount += 1;
			return hitTestCount === 1 ? otherScroll : button;
		});

		try {
			fireTouch("touchstart", button, touchAt(button, 0, 0));
			fireTouch("touchmove", button, touchAt(button, 0, 40));
			await settle();

			expect(backdrop).toHaveAttribute("data-swiping", "");
		} finally {
			restore();
		}
	});

	it("scrolls instead of swiping when a touch drag starts on an SVG inside scrolled content", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			rootProps: { swipeDirection: "down" },
			body: SVG_IN_SCROLL,
		});

		const scroll = page.getByTestId("scroll").element();
		const rect = page.getByTestId("rect").element();
		const backdrop = page.getByTestId("backdrop").element();

		defineSize(scroll, { scrollHeight: 160, clientHeight: 40 });
		scroll.scrollTop = 40;

		const restore = pointAt(() => rect);

		try {
			fireTouch("touchstart", rect, touchAt(rect, 0, 0));
			const prevented = !fireTouch("touchmove", rect, touchAt(rect, 0, 40));
			await settle();

			expect(prevented).toBe(false);
			expect(backdrop).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	it("does not start a mouse drag swipe from an SVG inside scrollable content", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			rootProps: { swipeDirection: "down" },
			body: SVG_IN_SCROLL,
		});

		const viewport = page.getByTestId("viewport").element();
		const scroll = page.getByTestId("scroll").element();
		const rect = page.getByTestId("rect").element();
		const backdrop = page.getByTestId("backdrop").element();

		defineSize(scroll, { scrollHeight: 160, clientHeight: 40 });

		const restore = pointAt(() => rect);

		try {
			dispatch(rect, "pointerdown", {
				button: 0,
				buttons: 1,
				pointerId: 1,
				clientX: 0,
				clientY: 0,
				pointerType: "mouse",
			});
			dispatch(viewport, "pointermove", {
				pointerId: 1,
				buttons: 1,
				clientX: 0,
				clientY: 40,
				pointerType: "mouse",
			});
			await settle();

			expect(backdrop).not.toHaveAttribute("data-swiping");
		} finally {
			restore();
		}
	});

	it("dismisses with a touch swipe down that starts on an SVG inside a top-edge scroll container", async () => {
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, {
			content: "body",
			onOpenChange,
			rootProps: { swipeDirection: "down" },
			body: SVG_IN_SCROLL,
		});

		const scroll = page.getByTestId("scroll").element();
		const rect = page.getByTestId("rect").element();
		const backdrop = page.getByTestId("backdrop").element();
		const popup = page.getByTestId("popup").element();
		defineSize(scroll, { scrollHeight: 160, clientHeight: 40 });
		scroll.scrollTop = 0;
		defineSize(popup, { offsetHeight: 200 });

		const restore = pointAt(() => rect);

		try {
			fireTouch("touchstart", rect, touchAt(rect, 0, 0));
			fireTouch("touchmove", rect, touchAt(rect, 0, 140));

			expect(backdrop).toHaveAttribute("data-swiping", "");

			fireTouch("touchend", rect, liftAt(rect, 0, 140));
			await settle();
		} finally {
			restore();
		}

		expect(onOpenChange).toHaveBeenCalledWith(false, expect.objectContaining({ reason: "swipe" }));
	});

	it("allows clicks on non-interactive elements without data-sohedra-swipe-ignore", async () => {
		const onClick = vi.fn();
		const onOpenChange = vi.fn();
		await render(DrawerViewportCase, {
			content: "content-body",
			onOpenChange,
			body: html(`<div data-testid="target">Action</div>`),
		});

		const target = page.getByTestId("target").element();
		target.addEventListener("click", onClick);
		const backdrop = page.getByTestId("backdrop").element();
		const restore = pointAt(() => target);

		try {
			fireTouch("touchstart", target, touchAt(target, 0, 0));
			dispatch(target, "pointerdown", { pointerType: "touch" });
			fireTouch("touchend", target, liftAt(target, 0, 0));
			dispatch(target, "click", { detail: 1 });
			await settle();
		} finally {
			restore();
		}

		expect(onClick).toHaveBeenCalledTimes(1);
		expect(onOpenChange).not.toHaveBeenCalled();
		expect(backdrop).not.toHaveAttribute("data-swiping");
	});

	describe("data-sohedra-swipe-ignore axis values", () => {
		type Point = { clientX: number; clientY: number };

		async function renderAxisDrawer(
			swipeDirection: "down" | "right",
			markup: string,
			onOpenChange: (...args: unknown[]) => void,
		) {
			await render(DrawerViewportCase, {
				content: "body",
				onOpenChange,
				rootProps: { swipeDirection },
				body: html(markup),
			});
		}

		// Each event 1ms after the last, as a synchronous dispatch is: the release velocity no longer
		// depends on how busy the browser is.
		let timeStamp = 1000;

		function swipe(target: HTMLElement, points: Point[]) {
			const restore = pointAt(() => target);
			timeStamp = 1000;
			try {
				fireTouch("touchstart", target, { ...touchAt(target, 100, 100), timeStamp });
				return points.map((point) =>
					fireTouch("touchmove", target, {
						touches: [createTouch(target, point)],
						timeStamp: (timeStamp += 1),
					}),
				);
			} finally {
				restore();
			}
		}

		function endSwipe(target: HTMLElement, point: Point) {
			fireTouch("touchend", target, {
				changedTouches: [createTouch(target, point)],
				timeStamp: (timeStamp += 1),
			});
		}

		it.each([
			["down", "y", { clientX: 100, clientY: 140 }],
			["right", "x", { clientX: 140, clientY: 100 }],
		] as const)(
			'ignores %s touch swipes from elements with the drawer axis value "%s"',
			async (swipeDirection, axis, end) => {
				const onOpenChange = vi.fn();
				await renderAxisDrawer(
					swipeDirection,
					`<div data-testid="target" data-sohedra-swipe-ignore="${axis}">Carousel</div>`,
					onOpenChange,
				);

				const target = page.getByTestId("target").element() as HTMLElement;
				expect(swipe(target, [end])).toEqual([true]);
				expect(page.getByTestId("backdrop").element() as HTMLElement).not.toHaveAttribute(
					"data-swiping",
				);

				endSwipe(target, end);
				await settle();

				expect(onOpenChange).not.toHaveBeenCalled();
			},
		);

		it.each([
			["down", "x", { clientX: 103, clientY: 101 }, { clientX: 140, clientY: 104 }],
			["right", "y", { clientX: 101, clientY: 103 }, { clientX: 104, clientY: 140 }],
		] as const)(
			'hands cross-axis drags in %s drawers to elements with the value "%s"',
			async (swipeDirection, axis, ambiguous, crossAxis) => {
				const onOpenChange = vi.fn();
				await renderAxisDrawer(
					swipeDirection,
					`<div data-testid="target" data-sohedra-swipe-ignore="${axis}">Carousel</div>`,
					onOpenChange,
				);

				const target = page.getByTestId("target").element() as HTMLElement;
				const popup = page.getByTestId("popup").element();
				const onTargetTouchMove = vi.fn();
				target.addEventListener("touchmove", onTargetTouchMove);
				expect(swipe(target, [ambiguous, crossAxis])).toEqual([true, true]);
				expect(onTargetTouchMove).toHaveBeenCalledTimes(2);
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-x")).toBe("0px");
				expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");

				endSwipe(target, crossAxis);
				await settle();

				expect(onOpenChange).not.toHaveBeenCalled();
			},
		);

		it.each(["marked", "scrollable"] as const)(
			"does not swipe or settle snap points while a %s cross-axis target handles the drag",
			async (kind) => {
				const onSnapPointChange = vi.fn();
				await render(DrawerViewportCase, {
					content: "body",
					rootProps: { snapPoints: [200, 360], onSnapPointChange },
					body: html(
						kind === "marked"
							? `<div data-testid="target" data-sohedra-swipe-ignore="x">Carousel</div>`
							: `<div data-testid="target" style="overflow-x: auto">Carousel</div>`,
					),
				});

				const target = page.getByTestId("target").element() as HTMLElement;
				if (kind === "scrollable") {
					defineSize(target, { scrollWidth: 400, clientWidth: 100 });
				}

				const crossAxis = { clientX: 140, clientY: 104 };
				expect(swipe(target, [{ clientX: 103, clientY: 101 }, crossAxis])).toEqual([true, true]);
				expect(page.getByTestId("backdrop").element() as HTMLElement).not.toHaveAttribute(
					"data-swiping",
				);
				expect(page.getByTestId("popup").element()).not.toHaveAttribute("data-swiping");

				endSwipe(target, crossAxis);
				await settle();

				expect(onSnapPointChange).not.toHaveBeenCalled();
			},
		);

		// The rows of "still swipes %s drawers from elements with the cross-axis value "%s"" that
		// drawer-viewport.test.ts's "hands a touch along a cross-axis swipe-ignore value …" leaves
		// out: the dispatch results, the right drawer and the dismissal.
		it.each([
			[
				"down",
				"x",
				[
					{ clientX: 101, clientY: 103 },
					{ clientX: 102, clientY: 140 },
					{ clientX: 102, clientY: 200 },
				],
			],
			[
				"right",
				"y",
				[
					{ clientX: 103, clientY: 101 },
					{ clientX: 140, clientY: 102 },
					{ clientX: 200, clientY: 102 },
				],
			],
		] as const)(
			'still swipes %s drawers from elements with the cross-axis value "%s"',
			async (swipeDirection, axis, points) => {
				const onOpenChange = vi.fn();
				await renderAxisDrawer(
					swipeDirection,
					`<div data-testid="target" data-sohedra-swipe-ignore="${axis}">Carousel</div>`,
					onOpenChange,
				);

				const target = page.getByTestId("target").element() as HTMLElement;
				expect(swipe(target, [...points])).toEqual([true, false, false]);

				endSwipe(target, points[2]);
				await settle();

				expect(onOpenChange).toHaveBeenCalledTimes(1);
				expect(onOpenChange.mock.calls[0]![0]).toBe(false);
				expect((onOpenChange.mock.calls[0]![1] as { reason: string }).reason).toBe("swipe");
			},
		);

		it("keeps an ancestor that ignores all directions in effect over a nested axis value", async () => {
			const onOpenChange = vi.fn();
			await renderAxisDrawer(
				"down",
				`<div data-sohedra-swipe-ignore>
					<div data-testid="target" data-sohedra-swipe-ignore="x">Carousel</div>
				</div>`,
				onOpenChange,
			);

			const target = page.getByTestId("target").element() as HTMLElement;
			const end = { clientX: 100, clientY: 140 };
			expect(swipe(target, [end])).toEqual([true]);

			endSwipe(target, end);
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});
});

describe("useSwipeDismiss", () => {
	it("keeps gating on a scrollable descendant of the other axis when `body` scrolls the page", async () => {
		const { body } = document;
		const html = document.documentElement;
		const previousBodyStyle = body.style.cssText;
		const previousHtmlStyle = html.style.cssText;
		html.style.cssText = "height: 100%; overflow-y: auto";
		body.style.cssText = "height: 100%; overflow-y: auto";
		onTestFinished(() => {
			body.style.cssText = previousBodyStyle;
			html.style.cssText = previousHtmlStyle;
		});

		await render(DrawerViewportCase, {
			content: "body",
			pageHeight: 5000,
			rootProps: { swipeDirection: "right" },
			viewportStyle: "position: fixed; inset: 0",
			popupStyle: "position: fixed; inset: 0",
			body: createRawSnippet(() => ({
				render: () =>
					`<div data-testid="scroll" style="overflow-x: auto; overflow-y: hidden; width: 100%; height: 100%"><div style="width: 5000px; height: 20px"></div></div>`,
			})),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		// Away from the start edge, so the horizontal scroller must refuse the rightward swipe.
		scroll.scrollLeft = 20;

		expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
		expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
		expect(scroll.scrollLeft).toBeGreaterThan(0);

		fireTouch("touchstart", scroll, {
			touches: [createTouch(scroll, { clientX: 50, clientY: 300 })],
		});
		fireTouch("touchmove", scroll, {
			touches: [createTouch(scroll, { clientX: 90, clientY: 300 })],
		});

		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
	});

	it("applies the drag transform imperatively while swiping", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			body: createRawSnippet(() => ({ render: () => `<div>Drag</div>` })),
		});
		const viewport = page.getByTestId("viewport").element();
		const element = page.getByTestId("popup").element();
		pointAtElement(element);

		dispatch(viewport, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 0,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		// The first move only establishes the drag baseline.
		dispatch(viewport, "pointermove", {
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 0,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		dispatch(viewport, "pointermove", {
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 40,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 40,
		});

		await settle();

		expect(element.style.transition).toBe("none");
		expect(element.style.transform).toMatch(/translate3d\(0px, ?40px, ?0(?:px)?\)/);
		expect(element.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("40px");
	});

	it("ignores pointer interactions that were default prevented", async () => {
		await render(DrawerViewportCase, {
			content: "body",
			body: createRawSnippet(() => ({
				render: () => `<div data-testid="child" style="height: 20px"></div>`,
				setup(node: Element) {
					node.addEventListener("pointerdown", (event) => event.preventDefault());
				},
			})),
		});

		const root = page.getByTestId("popup").element();
		const child = page.getByTestId("child").element();
		pointAtElement(child);

		dispatch(child, "pointerdown", {
			button: 0,
			buttons: 1,
			pointerId: 1,
			clientX: 0,
			clientY: 100,
			bubbles: true,
			pointerType: "mouse",
			movementX: 0,
			movementY: 0,
		});

		await settle();

		dispatch(child, "pointermove", {
			pointerId: 1,
			buttons: 1,
			clientX: 0,
			clientY: 150,
			bubbles: true,
			movementX: 0,
			movementY: 50,
		});

		await settle();

		expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping");
		expect(root.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
	});
});
