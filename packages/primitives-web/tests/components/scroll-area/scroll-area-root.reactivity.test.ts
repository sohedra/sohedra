// What the root's overflow state follows: the overflowEdgeThreshold prop (also when it changes),
// content that mounts after the first measurement, and how seldom a scroll brings its parts up to
// date.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { settle } from "../../kit/kit-frames.js";
import { scrollWithEvent } from "../../kit/kit-scroll.js";
import ScrollAreaDemo, { type ScrollbarSpec } from "./fixtures/scroll-area-demo.svelte";

const VIEWPORT_SIZE = 200;
const SCROLLABLE_CONTENT_SIZE = 1000;

const size = (width: number, height = width) => `width: ${width}px; height: ${height}px`;
const AREA_STYLE = size(VIEWPORT_SIZE);
const SCROLLABLE_STYLE = size(SCROLLABLE_CONTENT_SIZE);

const bothScrollbars = (
	vertical: Partial<ScrollbarSpec> = {},
	horizontal: Partial<ScrollbarSpec> = {},
): ScrollbarSpec[] => [
	{ orientation: "vertical", ...vertical },
	{ orientation: "horizontal", ...horizontal },
];

describe("ScrollArea.Root", () => {
	describe("overflow data attributes", () => {
		it("treats near-edge scroll offsets as fully scrolled", async () => {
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
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			const maxScrollTop = viewport.scrollHeight - viewport.clientHeight;
			const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;

			scrollWithEvent(viewport, { top: maxScrollTop - 0.5, left: maxScrollLeft - 0.5 });
			await settle();

			await expect.element(root).toHaveAttribute("data-overflow-y-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-y-end");
			await expect.element(root).toHaveAttribute("data-overflow-x-start");
			await expect.element(root).not.toHaveAttribute("data-overflow-x-end");
		});

		it("measures content mounted after the viewport initial measurement", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { "data-testid": "root", style: AREA_STYLE },
				contentProps: {},
				contentMounted: false,
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: [{ orientation: "vertical" }],
			});

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport");

			// Empty viewport: no overflow and kept out of tab order.
			await expect.element(root).not.toHaveAttribute("data-has-overflow-y");
			await expect.element(viewport).toHaveAttribute("tabindex", "-1");

			// The `show` button.
			await screen.rerender({ contentMounted: true });

			// Once oversized content mounts, overflow state and tab order must update.
			await expect.element(root).toHaveAttribute("data-has-overflow-x");
			await expect.element(root).toHaveAttribute("data-has-overflow-y");
			await expect.element(viewport).toHaveAttribute("tabindex", "0");
		});

		it("respects overflowEdgeThreshold and exposes scroll metrics", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: {
					"data-testid": "root",
					overflowEdgeThreshold: { xStart: 20, yStart: 5 },
					style: AREA_STYLE,
				},
				contentProps: { "data-testid": "content" },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{ props: { "data-testid": "scrollbar-vertical" } },
					{ props: { "data-testid": "scrollbar-horizontal" } },
				),
			});

			const viewport = screen.getByTestId("viewport");

			scrollWithEvent(viewport.element() as HTMLElement, { left: 15, top: 7 });

			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).toHaveAttribute("data-overflow-y-start");

			scrollWithEvent(viewport.element() as HTMLElement, { left: 35, top: 7 });

			await expect.element(viewport).toHaveAttribute("data-overflow-x-start");

			const viewportStyle = (viewport.element() as HTMLElement).style;
			const startPx = viewportStyle.getPropertyValue("--scroll-area-overflow-x-start");
			expect(startPx).toBe("35px");

			const horizontalEndPx = viewportStyle.getPropertyValue("--scroll-area-overflow-x-end");
			expect(horizontalEndPx).not.toBe("");
			expect(horizontalEndPx).not.toBe("0px");
		});

		it("applies numeric overflowEdgeThreshold to every edge", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { "data-testid": "root", overflowEdgeThreshold: 20, style: AREA_STYLE },
				contentProps: {},
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(),
			});

			const viewport = screen.getByTestId("viewport");
			const element = viewport.element() as HTMLElement;

			await expect.element(viewport).toHaveAttribute("data-has-overflow-x");

			scrollWithEvent(element, { left: 15, top: 15 });

			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-start");
			await expect.element(viewport).toHaveAttribute("data-overflow-x-end");
			await expect.element(viewport).toHaveAttribute("data-overflow-y-end");

			scrollWithEvent(element, {
				left: element.scrollWidth - element.clientWidth - 15,
				top: element.scrollHeight - element.clientHeight - 15,
			});

			await expect.element(viewport).toHaveAttribute("data-overflow-x-start");
			await expect.element(viewport).toHaveAttribute("data-overflow-y-start");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-x-end");
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-end");
		});

		it("recomputes overflow edges when overflowEdgeThreshold changes", async () => {
			const areaProps = (yStart: number) => ({
				rootProps: {
					"data-testid": "root",
					overflowEdgeThreshold: { yStart },
					style: AREA_STYLE,
				},
				contentProps: {},
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: [{ orientation: "vertical" } as const],
			});

			const screen = await render(ScrollAreaDemo, areaProps(5));

			const viewport = screen.getByTestId("viewport");

			scrollWithEvent(viewport.element() as HTMLElement, { top: 10 });
			await expect.element(viewport).toHaveAttribute("data-overflow-y-start");

			// Raising the threshold above the current offset must clear the edge without a new scroll.
			await screen.rerender(areaProps(20));
			await expect.element(viewport).not.toHaveAttribute("data-overflow-y-start");
		});
	});

	describe("context stability", () => {
		it("does not re-render parts on scroll when the corner size is unchanged", async () => {
			let commitCount = 0;

			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: AREA_STYLE },
				contentStyle: SCROLLABLE_STYLE,
				scrollbars: bothScrollbars(
					{ props: { style: "width: 10px" } },
					{ props: { style: "height: 10px" } },
				),
				cornerProps: { "data-testid": "corner" },
				onProbeCommit: () => {
					commitCount += 1;
				},
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			// Wait until both scrollbars are visible and the corner has been measured,
			// which is the precondition for the corner-size setter to run on scroll.
			await vi.waitFor(() =>
				expect(screen.getByTestId("corner").element().style.width).toBe("10px"),
			);
			await settle();

			const countBeforeScroll = commitCount;

			// Scrolling does not change the corner size, so no scroll-area part should
			// re-render. The kit's scroll flushes Svelte's updates synchronously.
			for (let i = 0; i < 3; i += 1) {
				scrollWithEvent(viewport, { top: 0, left: 0 });
			}

			expect(commitCount).toBe(countBeforeScroll);
		});
	});
});
