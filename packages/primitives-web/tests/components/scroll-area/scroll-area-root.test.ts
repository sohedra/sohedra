// ScrollArea.Root: the scrolling state it shows, how it sizes the thumbs and the corner from
// the viewport's layout, and the overflow attributes at rest and while scrolled. The scrolling
// state runs on fake time, where the DOM is read with plain `expect` after `settle()`: a retrying
// `expect.element` would advance the fake clock.
import { SCROLL_TIMEOUT } from "@sohedra/primitives-core/scroll-area";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { scrollWithEvent } from "../../kit/kit-scroll.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ScrollAreaDemo, { type ScrollbarSpec } from "./fixtures/scroll-area-demo.svelte";

const VIEWPORT_SIZE = 200;
const SCROLLABLE_CONTENT_SIZE = 1000;
const SCROLLBAR_WIDTH = 10;
const SCROLLBAR_HEIGHT = 10;

const size = (width: number, height = width) => `width: ${width}px; height: ${height}px`;
const AREA_STYLE = size(VIEWPORT_SIZE);
const SCROLLABLE_STYLE = size(SCROLLABLE_CONTENT_SIZE);

function getAttributeFlags(element: Element, names: string[]) {
	return Object.fromEntries(names.map((name) => [name, element.hasAttribute(name)]));
}

/**
 * Replaces the browser's ResizeObserver with one that never reports: `notify()` reports for
 * every observer at the moment the test chooses.
 */
async function withMockResizeObserver(run: (notify: () => Promise<void>) => Promise<void>) {
	const originalResizeObserver = window.ResizeObserver;
	const observers = new Set<ResizeObserverMock>();

	class ResizeObserverMock implements ResizeObserver {
		callback: ResizeObserverCallback;

		constructor(callback: ResizeObserverCallback) {
			this.callback = callback;
		}

		observe() {
			observers.add(this);
		}

		unobserve() {}

		disconnect() {
			observers.delete(this);
		}

		takeRecords() {
			return [];
		}
	}

	window.ResizeObserver = ResizeObserverMock;

	try {
		await run(async () => {
			expect(observers.size).toBeGreaterThan(0);
			observers.forEach((observer) => observer.callback([], observer));
			await settle();
		});
	} finally {
		window.ResizeObserver = originalResizeObserver;
	}
}

const bothScrollbars = (
	vertical: Partial<ScrollbarSpec> = {},
	horizontal: Partial<ScrollbarSpec> = {},
): ScrollbarSpec[] => [
	{ orientation: "vertical", ...vertical },
	{ orientation: "horizontal", ...horizontal },
];

describe("ScrollArea.Root", () => {
	describe("data-scrolling attribute", () => {
		useFakeTime();

		it("adds [data-scrolling] attribute when viewport is scrolled", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { "data-testid": "root", style: "width: 200px; height: 200px" },
				contentStyle: "width: 1000px; height: 1000px",
			});

			const root = screen.getByTestId("root").element();
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			expect(root).not.toHaveAttribute("data-scrolling");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { top: 1 });

			expect(root).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(root).not.toHaveAttribute("data-scrolling");

			// Test horizontal scrolling
			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { left: 1 });

			expect(root).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(root).not.toHaveAttribute("data-scrolling");
		});
	});

	describe("sizing", () => {
		it("recomputes thumb size when becoming visible without requiring scroll", async () => {
			const screen = await render(ScrollAreaDemo, {
				display: "none",
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: [
					{
						orientation: "vertical",
						props: { style: "display: flex" },
						thumb: { "data-testid": "vertical-thumb", style: "padding-block: 8px" },
					},
				],
			});

			// The `show` button.
			await screen.rerender({ display: "block" });

			const verticalThumb = (await screen
				.getByTestId("vertical-thumb")
				.findElement()) as HTMLElement;

			await vi.waitFor(() => {
				expect(
					getComputedStyle(verticalThumb).getPropertyValue("--scroll-area-thumb-height"),
				).not.toBe("0px");
			});
		});

		it("shows scrollbars after mount compute before the first ResizeObserver measurement", async () => {
			await withMockResizeObserver(async (notify) => {
				const screen = await render(ScrollAreaDemo, {
					rootProps: { style: AREA_STYLE },
					contentStyle: SCROLLABLE_STYLE,
					scrollbars: [
						{
							orientation: "vertical",
							props: { "data-testid": "vertical-scrollbar" },
							thumb: { "data-testid": "vertical-thumb" },
						},
					],
				});

				const verticalScrollbar = (await screen
					.getByTestId("vertical-scrollbar")
					.findElement()) as HTMLElement;

				await vi.waitFor(() => {
					expect(getComputedStyle(verticalScrollbar).visibility).toBe("visible");
				});

				await notify();

				await vi.waitFor(() => {
					expect(getComputedStyle(verticalScrollbar).visibility).toBe("visible");
				});
			});
		});

		it("shows keepMounted scrollbar track and thumb after mount compute", async () => {
			await withMockResizeObserver(async (notify) => {
				const screen = await render(ScrollAreaDemo, {
					rootProps: { style: AREA_STYLE },
					contentStyle: SCROLLABLE_STYLE,
					scrollbars: [
						{
							orientation: "vertical",
							props: { "data-testid": "vertical-scrollbar", keepMounted: true },
							thumb: { "data-testid": "vertical-thumb" },
						},
					],
				});

				const verticalScrollbar = (await screen
					.getByTestId("vertical-scrollbar")
					.findElement()) as HTMLElement;
				const verticalThumb = (await screen
					.getByTestId("vertical-thumb")
					.findElement()) as HTMLElement;

				await vi.waitFor(() => {
					expect(getComputedStyle(verticalScrollbar).visibility).toBe("visible");
				});
				await vi.waitFor(() => {
					expect(getComputedStyle(verticalThumb).visibility).toBe("visible");
				});

				await notify();

				await vi.waitFor(() => {
					expect(getComputedStyle(verticalScrollbar).visibility).toBe("visible");
				});
				await vi.waitFor(() => {
					expect(getComputedStyle(verticalThumb).visibility).toBe("visible");
				});
			});
		});

		it("recomputes corner size when content starts overflowing", async () => {
			await withMockResizeObserver(async (notify) => {
				const areaProps = (contentSize: number) => ({
					rootProps: { style: AREA_STYLE },
					contentStyle: size(contentSize),
					scrollbars: bothScrollbars(
						{ props: { "data-testid": "scrollbar-vertical", style: "width: 11px" } },
						{ props: { "data-testid": "scrollbar-horizontal", style: "height: 13px" } },
					),
					cornerProps: { "data-testid": "corner" },
				});

				const screen = await render(ScrollAreaDemo, areaProps(VIEWPORT_SIZE / 2));

				await notify();

				expect(screen.getByTestId("corner").query()).toBe(null);

				await screen.rerender(areaProps(SCROLLABLE_CONTENT_SIZE));

				await notify();

				await vi.waitFor(() => {
					expect(screen.getByTestId("corner").element().style.width).toBe("11px");
				});
				await vi.waitFor(() => {
					expect(screen.getByTestId("corner").element().style.height).toBe("13px");
				});
			});
		});

		it("clears corner, overflow attributes, and metrics when content stops overflowing", async () => {
			await withMockResizeObserver(async (notify) => {
				const screen = await render(ScrollAreaDemo, {
					rootProps: { "data-testid": "root", style: AREA_STYLE },
					contentStyle: SCROLLABLE_STYLE,
					scrollbars: bothScrollbars(
						{ props: { keepMounted: true, style: `width: ${SCROLLBAR_WIDTH}px` } },
						{ props: { keepMounted: true, style: `height: ${SCROLLBAR_HEIGHT}px` } },
					),
					cornerProps: { "data-testid": "corner" },
				});
				const root = screen.getByTestId("root");
				const viewport = screen.getByTestId("viewport").element() as HTMLElement;

				await expect.element(root).toHaveAttribute("data-has-overflow-x");
				await expect.element(root).toHaveAttribute("data-has-overflow-y");
				await expect.element(screen.getByTestId("corner")).toBeInTheDocument();
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-x-end")).not.toBe("0px");
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-y-end")).not.toBe("0px");

				// The `shrink` button.
				await screen.rerender({ contentStyle: size(VIEWPORT_SIZE / 2) });
				await notify();

				await expect.element(root).not.toHaveAttribute("data-has-overflow-x");
				await expect.element(root).not.toHaveAttribute("data-has-overflow-y");
				expect(screen.getByTestId("corner").query()).toBe(null);
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-x-start")).toBe("0px");
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-x-end")).toBe("0px");
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-y-start")).toBe("0px");
				expect(viewport.style.getPropertyValue("--scroll-area-overflow-y-end")).toBe("0px");
			});
		});

		it("should correctly set thumb height and width based on scrollable content", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{
						props: { "data-testid": "vertical-scrollbar" },
						thumb: { "data-testid": "vertical-thumb" },
					},
					{
						props: { "data-testid": "horizontal-scrollbar" },
						thumb: { "data-testid": "horizontal-thumb" },
					},
				),
			});

			const verticalThumb = screen.getByTestId("vertical-thumb").element();
			const horizontalThumb = screen.getByTestId("horizontal-thumb").element();

			const expectedThumbSize = `${(VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE) * VIEWPORT_SIZE}px`;

			await vi.waitFor(() => {
				expect(getComputedStyle(verticalThumb).getPropertyValue("--scroll-area-thumb-height")).toBe(
					expectedThumbSize,
				);
			});
			await vi.waitFor(() => {
				expect(
					getComputedStyle(horizontalThumb).getPropertyValue("--scroll-area-thumb-width"),
				).toBe(expectedThumbSize);
			});
		});

		it("should not add padding for overlay scrollbars", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{ props: { style: `width: ${SCROLLBAR_WIDTH}px; height: 100%` }, thumb: false },
					{ props: { style: `height: ${SCROLLBAR_HEIGHT}px; width: 100%` }, thumb: false },
				),
			});

			const contentWrapper = screen.getByTestId("viewport").element().firstElementChild!;
			const style = getComputedStyle(contentWrapper);

			expect(style.paddingLeft).toBe("0px");
			expect(style.paddingRight).toBe("0px");
			expect(style.paddingBottom).toBe("0px");
		});

		it("accounts for scrollbar padding", async () => {
			const PADDING = 8;

			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{
						props: { "data-testid": "vertical-scrollbar", style: `padding-block: ${PADDING}px` },
						thumb: { "data-testid": "vertical-thumb" },
					},
					{
						props: {
							"data-testid": "horizontal-scrollbar",
							style: `padding-inline: ${PADDING}px`,
						},
						thumb: { "data-testid": "horizontal-thumb" },
					},
				),
			});

			const verticalThumb = screen.getByTestId("vertical-thumb").element();
			const horizontalThumb = screen.getByTestId("horizontal-thumb").element();

			const expectedThumbSize = `${(VIEWPORT_SIZE - PADDING * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;

			await vi.waitFor(() => {
				expect(getComputedStyle(verticalThumb).getPropertyValue("--scroll-area-thumb-height")).toBe(
					expectedThumbSize,
				);
			});
			await vi.waitFor(() => {
				expect(
					getComputedStyle(horizontalThumb).getPropertyValue("--scroll-area-thumb-width"),
				).toBe(expectedThumbSize);
			});
		});

		it("accounts for scrollbar margin", async () => {
			const margin = 11;
			const viewportSize = 390;

			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: size(viewportSize) },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{
						props: { "data-testid": "vertical-scrollbar", style: `margin-block: ${margin}px` },
						thumb: { "data-testid": "vertical-thumb" },
					},
					{
						props: { "data-testid": "horizontal-scrollbar", style: `margin-inline: ${margin}px` },
						thumb: { "data-testid": "horizontal-thumb" },
					},
				),
			});

			const verticalThumb = screen.getByTestId("vertical-thumb").element();
			const horizontalThumb = screen.getByTestId("horizontal-thumb").element();
			const expectedThumbSize = `${(viewportSize - margin * 2) * (viewportSize / SCROLLABLE_CONTENT_SIZE)}px`;

			await vi.waitFor(() => {
				expect(getComputedStyle(verticalThumb).getPropertyValue("--scroll-area-thumb-height")).toBe(
					expectedThumbSize,
				);
			});
			await vi.waitFor(() => {
				expect(
					getComputedStyle(horizontalThumb).getPropertyValue("--scroll-area-thumb-width"),
				).toBe(expectedThumbSize);
			});
		});

		it("accounts for thumb margin", async () => {
			const MARGIN = 8;

			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{
						props: { "data-testid": "vertical-scrollbar" },
						thumb: { "data-testid": "vertical-thumb", style: `margin-block: ${MARGIN}px` },
					},
					{
						props: { "data-testid": "horizontal-scrollbar" },
						thumb: { "data-testid": "horizontal-thumb", style: `margin-inline: ${MARGIN}px` },
					},
				),
			});

			const verticalThumb = screen.getByTestId("vertical-thumb").element();
			const horizontalThumb = screen.getByTestId("horizontal-thumb").element();

			const expectedThumbSize = `${(VIEWPORT_SIZE - MARGIN * 2) * (VIEWPORT_SIZE / SCROLLABLE_CONTENT_SIZE)}px`;

			await vi.waitFor(() => {
				expect(getComputedStyle(verticalThumb).getPropertyValue("--scroll-area-thumb-height")).toBe(
					expectedThumbSize,
				);
			});
			await vi.waitFor(() => {
				expect(
					getComputedStyle(horizontalThumb).getPropertyValue("--scroll-area-thumb-width"),
				).toBe(expectedThumbSize);
			});
		});
	});

	describe("overflow data attributes", () => {
		it("applies data attributes on root, viewport and scrollbars based on overflow and edges", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { "data-testid": "root", style: AREA_STYLE },
				contentProps: { "data-testid": "content" },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{ props: { "data-testid": "scrollbar-vertical" } },
					{ props: { "data-testid": "scrollbar-horizontal" } },
				),
			});

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport");
			const content = screen.getByTestId("content");
			const vScrollbar = screen.getByTestId("scrollbar-vertical");
			const hScrollbar = screen.getByTestId("scrollbar-horizontal");

			// Initial: at start (top/left)
			const allAttributes = [
				"data-has-overflow-x",
				"data-has-overflow-y",
				"data-overflow-x-start",
				"data-overflow-x-end",
				"data-overflow-y-start",
				"data-overflow-y-end",
			];
			const atStart = {
				"data-has-overflow-x": true,
				"data-has-overflow-y": true,
				"data-overflow-x-start": false,
				"data-overflow-x-end": true,
				"data-overflow-y-start": false,
				"data-overflow-y-end": true,
			};

			await vi.waitFor(() => {
				expect({
					root: getAttributeFlags(root.element(), allAttributes),
					viewport: getAttributeFlags(viewport.element(), allAttributes),
					content: getAttributeFlags(content.element(), allAttributes),
					vScrollbar: getAttributeFlags(vScrollbar.element(), [
						"data-has-overflow-y",
						"data-overflow-y-start",
						"data-overflow-y-end",
					]),
					hScrollbar: getAttributeFlags(hScrollbar.element(), [
						"data-has-overflow-x",
						"data-overflow-x-start",
						"data-overflow-x-end",
					]),
				}).toEqual({
					root: atStart,
					viewport: atStart,
					content: atStart,
					vScrollbar: {
						"data-has-overflow-y": true,
						"data-overflow-y-start": false,
						"data-overflow-y-end": true,
					},
					hScrollbar: {
						"data-has-overflow-x": true,
						"data-overflow-x-start": false,
						"data-overflow-x-end": true,
					},
				});
			});

			// Scroll to middle
			const viewportElement = viewport.element() as HTMLElement;
			const halfY = (viewportElement.scrollHeight - viewportElement.clientHeight) / 2;
			const halfX = (viewportElement.scrollWidth - viewportElement.clientWidth) / 2;
			scrollWithEvent(viewportElement, { top: halfY, left: halfX });
			await settle();

			await expect.element(root).toHaveAttribute("data-overflow-y-start");
			await expect.element(root).toHaveAttribute("data-overflow-y-end");
			await expect.element(root).toHaveAttribute("data-overflow-x-start");
			await expect.element(root).toHaveAttribute("data-overflow-x-end");

			await expect.element(viewport).toHaveAttribute("data-overflow-y-start");
			await expect.element(viewport).toHaveAttribute("data-overflow-y-end");
			await expect.element(viewport).toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).toHaveAttribute("data-overflow-x-end");
			await expect.element(content).toHaveAttribute("data-overflow-y-start");
			await expect.element(content).toHaveAttribute("data-overflow-y-end");
			await expect.element(content).toHaveAttribute("data-overflow-x-start");
			await expect.element(content).toHaveAttribute("data-overflow-x-end");

			await expect.element(vScrollbar).toHaveAttribute("data-overflow-y-start");
			await expect.element(vScrollbar).toHaveAttribute("data-overflow-y-end");
			await expect.element(hScrollbar).toHaveAttribute("data-overflow-x-start");
			await expect.element(hScrollbar).toHaveAttribute("data-overflow-x-end");

			// Scroll to end
			scrollWithEvent(viewportElement, {
				top: viewportElement.scrollHeight - viewportElement.clientHeight,
				left: viewportElement.scrollWidth - viewportElement.clientWidth,
			});
			await settle();

			await expect.element(root).toHaveAttribute("data-overflow-y-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(root).toHaveAttribute("data-overflow-x-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-end");

			await expect.element(viewport).toHaveAttribute("data-overflow-y-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(viewport).toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-end");
			await expect.element(content).toHaveAttribute("data-overflow-y-start");
			await expect.element(content).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(content).toHaveAttribute("data-overflow-x-start");
			await expect.element(content).not.toHaveAttribute("data-overflow-x-end");

			await expect.element(vScrollbar).toHaveAttribute("data-overflow-y-start");
			await expect.element(vScrollbar).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(hScrollbar).toHaveAttribute("data-overflow-x-start");
			await expect.element(hScrollbar).not.toHaveAttribute("data-overflow-x-end");
		});

		it("does not add state attributes when content does not overflow", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { "data-testid": "root", style: AREA_STYLE },
				contentProps: { "data-testid": "content" },
				contentStyle: size(VIEWPORT_SIZE / 2),
				scrollbars: bothScrollbars(
					{ props: { keepMounted: true, "data-testid": "scrollbar-vertical" } },
					{ props: { keepMounted: true, "data-testid": "scrollbar-horizontal" } },
				),
			});

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport");
			const content = screen.getByTestId("content");
			const vScrollbar = screen.getByTestId("scrollbar-vertical");
			const hScrollbar = screen.getByTestId("scrollbar-horizontal");

			await expect.element(root).not.toHaveAttribute("data-has-overflow-x");
			await expect.element(root).not.toHaveAttribute("data-has-overflow-y");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-end");
			await expect.element(root).not.toHaveAttribute("data-overflow-y-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-y-end");

			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-end");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(content).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(content).not.toHaveAttribute("data-overflow-x-end");
			await expect.element(content).not.toHaveAttribute("data-overflow-y-start");
			await expect.element(content).not.toHaveAttribute("data-overflow-y-end");

			await expect.element(vScrollbar).not.toHaveAttribute("data-overflow-y-start");
			await expect.element(vScrollbar).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(hScrollbar).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(hScrollbar).not.toHaveAttribute("data-overflow-x-end");
		});
	});
});
