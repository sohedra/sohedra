// ScrollArea.Scrollbar: hidden from the accessibility tree, its orientation, the scrolling state
// of its own axis (on fake time, where the DOM is read with plain `expect`: a retrying
// `expect.element` would advance the fake clock), the hover state, and its overflow attributes.
import { SCROLL_TIMEOUT } from "@sohedra/primitives-core/scroll-area";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { scrollWithEvent } from "../../kit/kit-scroll.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ScrollAreaScrollbarWithoutRef from "./fixtures/scroll-area-scrollbar-without-ref.svelte";
import ScrollAreaScrollbars from "./fixtures/scroll-area-scrollbars.svelte";

const SIZED_ROOT = { style: "width: 200px; height: 200px" };
const FULL_VIEWPORT = { "data-testid": "viewport", style: "width: 100%; height: 100%" };
const LARGE_CONTENT = "width: 1000px; height: 1000px";

describe("ScrollArea.Scrollbar", () => {
	it("is hidden from the accessibility tree by default", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			scrollbars: [{ props: { keepMounted: true, "data-testid": "scrollbar" } }],
		});

		await expect.element(screen.getByTestId("scrollbar")).toHaveAttribute("aria-hidden", "true");
	});

	it("allows overriding aria-hidden", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			scrollbars: [
				{ props: { keepMounted: true, "data-testid": "scrollbar", "aria-hidden": undefined } },
			],
		});

		await expect.element(screen.getByTestId("scrollbar")).not.toHaveAttribute("aria-hidden");
	});

	it("sets the orientation data attribute", async () => {
		const screen = await render(ScrollAreaScrollbars, {
			scrollbars: [
				{ props: { orientation: "horizontal", keepMounted: true, "data-testid": "scrollbar" } },
			],
		});

		await expect
			.element(screen.getByTestId("scrollbar"))
			.toHaveAttribute("data-orientation", "horizontal");
	});

	it("supports a custom scrollbar renderer that does not forward its ref", async () => {
		const screen = await render(ScrollAreaScrollbarWithoutRef);

		await expect.element(screen.getByTestId("scrollbar")).toBeInTheDocument();
	});

	describe("data-scrolling attribute", () => {
		useFakeTime();

		it("adds [data-scrolling] attribute when viewport is scrolled in the correct direction", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: SIZED_ROOT,
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [
					{ props: { orientation: "vertical", "data-testid": "vertical", keepMounted: true } },
					{ props: { orientation: "horizontal", "data-testid": "horizontal", keepMounted: true } },
				],
				corner: true,
			});

			const verticalScrollbar = screen.getByTestId("vertical").element();
			const horizontalScrollbar = screen.getByTestId("horizontal").element();
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			expect(verticalScrollbar).not.toHaveAttribute("data-scrolling");
			expect(horizontalScrollbar).not.toHaveAttribute("data-scrolling");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { top: 1 });

			expect(verticalScrollbar).toHaveAttribute("data-scrolling", "");
			expect(horizontalScrollbar).not.toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT - 1);

			expect(verticalScrollbar).toHaveAttribute("data-scrolling", "");
			expect(horizontalScrollbar).not.toHaveAttribute("data-scrolling", "");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { left: 1 });

			await rest(1); // vertical just finished

			expect(verticalScrollbar).not.toHaveAttribute("data-scrolling");
			expect(horizontalScrollbar).toHaveAttribute("data-scrolling");

			await rest(SCROLL_TIMEOUT - 2); // already ticked 1ms above

			expect(verticalScrollbar).not.toHaveAttribute("data-scrolling");
			expect(horizontalScrollbar).toHaveAttribute("data-scrolling");

			await rest(1);

			expect(verticalScrollbar).not.toHaveAttribute("data-scrolling");
			expect(horizontalScrollbar).not.toHaveAttribute("data-scrolling");
		});
	});

	describe("data-hovering attribute", () => {
		it("detects a viewport that is already hovered on mount", async () => {
			const originalMatches = Element.prototype.matches;
			const matchesSpy = vi.spyOn(Element.prototype, "matches").mockImplementation(function matches(
				this: Element,
				selector: string,
			) {
				if (selector === ":hover" && (this as HTMLElement).dataset.testid === "viewport") {
					return true;
				}
				return originalMatches.call(this, selector);
			});

			try {
				const screen = await render(ScrollAreaScrollbars, {
					viewportProps: { "data-testid": "viewport" },
					scrollbars: [{ props: { "data-testid": "scrollbar", keepMounted: true } }],
				});

				await expect.element(screen.getByTestId("scrollbar")).toHaveAttribute("data-hovering");
			} finally {
				matchesSpy.mockRestore();
			}
		});

		it("does not enter hover state for touch pointers", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: { "data-testid": "root" },
				viewportProps: { "data-testid": "viewport" },
				scrollbars: [{ props: { "data-testid": "scrollbar", keepMounted: true } }],
			});

			const viewport = screen.getByTestId("viewport");
			const scrollbar = screen.getByTestId("scrollbar");

			// The root's `pointerenter`: the root listens to the native event, which doesn't bubble.
			dispatch(screen.getByTestId("root"), "pointerenter", { pointerType: "touch" });
			dispatch(viewport, "pointerenter", { pointerType: "touch" });

			await expect.element(scrollbar).not.toHaveAttribute("data-hovering");
		});

		it("adds [data-hovering] when the synthetic pointer target differs from the native path", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: { "data-testid": "root", ...SIZED_ROOT },
				viewportProps: FULL_VIEWPORT,
				contentStyle: LARGE_CONTENT,
				scrollbars: [
					{ props: { orientation: "vertical", "data-testid": "vertical", keepMounted: true } },
				],
			});

			const root = screen.getByTestId("root");
			const viewport = screen.getByTestId("viewport").element();
			const verticalScrollbar = screen.getByTestId("vertical");

			// Real browser runs can start with the viewport already hovered because
			// ScrollArea.Viewport syncs `:hover` on mount.
			dispatch(root, "pointerleave", { pointerType: "mouse" });
			await expect.element(verticalScrollbar).not.toHaveAttribute("data-hovering");

			// The listeners see the shadow host; the composed path starts inside its shadow root.
			const host = viewport.firstElementChild!;
			const inner = host.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));
			const event = new PointerEvent("pointermove", {
				bubbles: true,
				composed: true,
				pointerType: "mouse",
			});

			dispatch(inner, event);

			await expect.element(verticalScrollbar).toHaveAttribute("data-hovering", "");

			dispatch(root, "pointerleave", { pointerType: "mouse" });

			await expect.element(verticalScrollbar).not.toHaveAttribute("data-hovering");
		});
	});

	describe("data overflow attributes (scrollbars)", () => {
		const VIEWPORT_SIZE = 200;
		const SCROLLABLE_CONTENT_SIZE = 1000;

		it("applies data attributes on vertical and horizontal scrollbars", async () => {
			const screen = await render(ScrollAreaScrollbars, {
				rootProps: { style: `width: ${VIEWPORT_SIZE}px; height: ${VIEWPORT_SIZE}px` },
				viewportProps: FULL_VIEWPORT,
				contentStyle: `width: ${SCROLLABLE_CONTENT_SIZE}px; height: ${SCROLLABLE_CONTENT_SIZE}px`,
				scrollbars: [
					{ props: { orientation: "vertical", "data-testid": "scrollbar-vertical" }, thumb: {} },
					{
						props: { orientation: "horizontal", "data-testid": "scrollbar-horizontal" },
						thumb: {},
					},
				],
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;
			const vScrollbar = screen.getByTestId("scrollbar-vertical");
			const hScrollbar = screen.getByTestId("scrollbar-horizontal");

			await vi.waitFor(() => {
				const vElement = vScrollbar.element();
				const hElement = hScrollbar.element();
				expect({
					vHasOverflowY: vElement.hasAttribute("data-has-overflow-y"),
					vOverflowYStart: vElement.hasAttribute("data-overflow-y-start"),
					vOverflowYEnd: vElement.hasAttribute("data-overflow-y-end"),
					hHasOverflowX: hElement.hasAttribute("data-has-overflow-x"),
					hOverflowXStart: hElement.hasAttribute("data-overflow-x-start"),
					hOverflowXEnd: hElement.hasAttribute("data-overflow-x-end"),
				}).toEqual({
					vHasOverflowY: true,
					vOverflowYStart: false,
					vOverflowYEnd: true,
					hHasOverflowX: true,
					hOverflowXStart: false,
					hOverflowXEnd: true,
				});
			});

			// Scroll to middle
			const halfY = (viewport.scrollHeight - viewport.clientHeight) / 2;
			const halfX = (viewport.scrollWidth - viewport.clientWidth) / 2;
			scrollWithEvent(viewport, { top: halfY, left: halfX });
			await settle();

			await expect.element(vScrollbar).toHaveAttribute("data-overflow-y-start");
			await expect.element(vScrollbar).toHaveAttribute("data-overflow-y-end");
			await expect.element(hScrollbar).toHaveAttribute("data-overflow-x-start");
			await expect.element(hScrollbar).toHaveAttribute("data-overflow-x-end");
		});
	});
});
