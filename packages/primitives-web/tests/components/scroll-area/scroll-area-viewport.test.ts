// ScrollArea.Viewport: its tab stop and native scrollbar, a scroll callback that unmounts it, the
// scrolling state it shows (on fake time, the DOM read with plain `expect`: a retrying
// `expect.element` would advance the fake clock), and its overflow attributes.
import { SCROLL_TIMEOUT } from "@sohedra/primitives-core/scroll-area";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { ScrollArea } from "#lib/components/scroll-area/index.js";
import { DISABLE_SCROLLBAR_ATTRIBUTE } from "#lib/foundation/kernel/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import { scrollWithEvent } from "../../kit/kit-scroll.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import ScrollAreaDemo from "./fixtures/scroll-area-demo.svelte";

describe("ScrollArea.Viewport", () => {
	// Where `scrollbar-width` works, WebKit would restyle the subtree of an element styled by
	// `::-webkit-scrollbar` on every change of the overflow variables it inherits.
	it("hides the native scrollbar with ::-webkit-scrollbar only where scrollbar-width doesn't work", async () => {
		const screen = await render(ScrollAreaDemo);

		const viewport = screen.getByTestId("viewport").element();
		expect(getComputedStyle(viewport).scrollbarWidth).toBe("none");

		/** The selectors of the rules that apply in this browser, inside `@supports` too. */
		const applying = (rules: CSSRuleList): string[] =>
			Array.from(rules).flatMap((rule) => {
				if (rule instanceof CSSSupportsRule) {
					return CSS.supports(rule.conditionText) ? applying(rule.cssRules) : [];
				}
				return rule instanceof CSSStyleRule ? [rule.selectorText] : [];
			});
		const style = document.querySelector(`style[${DISABLE_SCROLLBAR_ATTRIBUTE}]`);
		const selectors =
			style instanceof HTMLStyleElement && style.sheet ? applying(style.sheet.cssRules) : [];
		expect(selectors).not.toEqual([]);
		expect(selectors.some((selector) => selector.includes("::-webkit-scrollbar"))).toBe(
			!CSS.supports("scrollbar-width", "none"),
		);
	});

	it("does not use a presentational role on the focusable viewport", async () => {
		const screen = await render(ScrollAreaDemo, {
			viewportStyle: "",
			viewportProps: { tabindex: 0 },
		});

		const viewport = screen.getByTestId("viewport");

		await expect.element(viewport).not.toHaveAttribute("role", "presentation");
		await expect.element(viewport).toHaveAttribute("tabindex", "0");
	});

	it("handles a user scroll callback unmounting the viewport", async () => {
		let unmountViewport = async () => {};

		const screen = await render(ScrollAreaDemo, {
			viewportStyle: "",
			viewportProps: {
				onscroll: () => {
					void unmountViewport();
				},
			},
		});
		unmountViewport = () => screen.rerender({ viewportMounted: false });

		expect(() => dispatch(screen.getByTestId("viewport"), "scroll")).not.toThrow();
		await expect.poll(() => screen.getByTestId("viewport").query()).toBe(null);
	});

	describe("data-scrolling attribute", () => {
		useFakeTime();

		const AREA = {
			rootProps: { style: "width: 200px; height: 200px" },
			contentStyle: "width: 1000px; height: 1000px",
		};

		it("adds [data-scrolling] attribute when viewport is scrolled", async () => {
			const screen = await render(ScrollAreaDemo, AREA);

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			expect(viewport).not.toHaveAttribute("data-scrolling");

			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { top: 1 });

			expect(viewport).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(viewport).not.toHaveAttribute("data-scrolling");

			// Test horizontal scrolling
			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { left: 1 });

			expect(viewport).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});

		it("ignores data-scrolling during programmatic scroll", async () => {
			const screen = await render(ScrollAreaDemo, {
				...AREA,
				viewportStyle: "width: 100%; height: 100%; pointer-events: none",
			});

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			// No user interaction before the scroll event, as with `scrollTo()`.
			// `pointer-events: none` isolates this from the browser's real pointer.
			scrollWithEvent(viewport, { top: 1 });

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});

		it("adds [data-scrolling] in touch modality even when the gesture delivers no events", async () => {
			const screen = await render(ScrollAreaDemo, AREA);

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			// The initial touch is delivered normally and establishes touch modality.
			dispatch(viewport, "pointerdown", { pointerType: "touch" });

			// A touch that catches an in-flight momentum scroll or rubber-band
			// bounce is consumed natively by WebKit: no touch/pointer events fire
			// for the whole gesture, only scroll events after an arbitrary pause.
			await rest(200);
			scrollWithEvent(viewport, { top: 1 });

			expect(viewport).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});

		it("keeps ignoring programmatic scrolls in mouse modality", async () => {
			const screen = await render(ScrollAreaDemo, AREA);

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			dispatch(viewport, "pointerdown", { pointerType: "mouse" });

			await rest(200);
			scrollWithEvent(viewport, { top: 1 });

			await rest(SCROLL_TIMEOUT);

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});

		it("restores programmatic scroll suppression after modality flips back to mouse", async () => {
			const screen = await render(ScrollAreaDemo, {
				...AREA,
				rootProps: { ...AREA.rootProps, "data-testid": "root" },
			});

			const root = screen.getByTestId("root").element();
			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			dispatch(viewport, "pointerdown", { pointerType: "touch" });
			scrollWithEvent(viewport, { top: 1 });

			expect(viewport).toHaveAttribute("data-scrolling", "");

			await rest(SCROLL_TIMEOUT);

			expect(viewport).not.toHaveAttribute("data-scrolling");

			// A mouse pointermove on the root (not the viewport, whose own
			// handlers mark user interaction) switches back to mouse modality.
			dispatch(root, "pointermove", { pointerType: "mouse" });
			scrollWithEvent(viewport, { top: 2 });

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});

		it("removes [data-scrolling] after timeout", async () => {
			const screen = await render(ScrollAreaDemo, AREA);

			const viewport = screen.getByTestId("viewport").element() as HTMLElement;

			// Start scrolling
			dispatch(viewport, "pointerenter");
			scrollWithEvent(viewport, { top: 1 });

			expect(viewport).toHaveAttribute("data-scrolling", "");

			// Wait less than timeout - should still be scrolling
			await rest(SCROLL_TIMEOUT - 1);

			expect(viewport).toHaveAttribute("data-scrolling", "");

			// Wait for remaining timeout
			await rest(1);

			expect(viewport).not.toHaveAttribute("data-scrolling");
		});
	});

	describe("overflow data attributes (viewport)", () => {
		const VIEWPORT_SIZE = 200;
		const SCROLLABLE_CONTENT_SIZE = 1000;

		it("applies data attributes on viewport", async () => {
			const screen = await render(ScrollAreaDemo, {
				rootProps: { style: `width: ${VIEWPORT_SIZE}px; height: ${VIEWPORT_SIZE}px` },
				contentStyle: `width: ${SCROLLABLE_CONTENT_SIZE}px; height: ${SCROLLABLE_CONTENT_SIZE}px`,
			});

			const viewport = screen.getByTestId("viewport").element();

			await vi.waitFor(() => {
				expect({
					hasOverflowX: viewport.hasAttribute("data-has-overflow-x"),
					hasOverflowY: viewport.hasAttribute("data-has-overflow-y"),
					overflowXStart: viewport.hasAttribute("data-overflow-x-start"),
					overflowXEnd: viewport.hasAttribute("data-overflow-x-end"),
					overflowYStart: viewport.hasAttribute("data-overflow-y-start"),
					overflowYEnd: viewport.hasAttribute("data-overflow-y-end"),
				}).toEqual({
					hasOverflowX: true,
					hasOverflowY: true,
					overflowXStart: false,
					overflowXEnd: true,
					overflowYStart: false,
					overflowYEnd: true,
				});
			});
		});
	});

	it("reads no layout while its content is hidden, and measures once it shows", async () => {
		const scrollHeight = vi.spyOn(Element.prototype, "scrollHeight", "get");
		const clientHeight = vi.spyOn(Element.prototype, "clientHeight", "get");
		const props = {
			contentVisibility: "hidden",
			rootProps: { style: "width: 200px; height: 200px" },
			contentStyle: "height: 1000px",
			scrollbars: [
				{
					orientation: "vertical" as const,
					props: { "data-testid": "scrollbar", style: "width: 10px" },
				},
			],
		};
		const screen = await render(ScrollAreaDemo, props);
		await nextFrame();
		await nextFrame();

		const viewport = screen.getByTestId("viewport").element();
		const reads = () =>
			[...scrollHeight.mock.contexts, ...clientHeight.mock.contexts].filter(
				(element) => element === viewport,
			).length;
		expect(reads()).toBe(0);
		expect(viewport).not.toHaveAttribute("data-has-overflow-y");

		await screen.rerender({ contentVisibility: "visible" });

		await expect.poll(() => viewport.hasAttribute("data-has-overflow-y")).toBe(true);
		await expect.element(screen.getByTestId("scrollbar")).toBeVisible();
	});

	it("throws a descriptive error when rendered outside <ScrollArea.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(ScrollArea.Viewport as never)).rejects.toThrow(
				"Sohedra: <ScrollArea.Viewport> must be placed within <ScrollArea.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});
});
