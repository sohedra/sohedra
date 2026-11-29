// Select's scroll arrows: the list stepped item by item while the pointer rests on one (on fake
// timers, so the DOM is read with a plain `expect` after `settle()`), and the arrows showing and
// hiding as the list scrolls. The scrollers' and items' geometry is stubbed.

import { createAttachmentKey } from "svelte/attachments";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectScrollArrowAlone from "./fixtures/select-scroll-arrow-alone.svelte";

const DEFAULT_ITEM_OFFSETS = [0, 40, 80, 120, 160, 200, 240, 280, 320, 360];
const THREE = [
	{ value: "one", label: "One" },
	{ value: "two", label: "Two" },
	{ value: "three", label: "Three" },
];

const listbox = () => page.getByRole("listbox");
const trigger = () => page.getByRole("combobox");

/** Stubs a scroller's geometry; `scrollTop` reads and writes through `scroll`. */
function stubScroller(
	geometry: { scrollHeight: number; clientHeight: number },
	scroll: { get(): number; set(value: number): void },
) {
	return {
		[createAttachmentKey()]: (node: HTMLElement) => {
			Object.defineProperty(node, "scrollTop", {
				configurable: true,
				get: () => scroll.get(),
				set: (value: number) => {
					scroll.set(value);
				},
			});
			Object.defineProperty(node, "scrollHeight", {
				value: geometry.scrollHeight,
				configurable: true,
			});
			Object.defineProperty(node, "clientHeight", {
				value: geometry.clientHeight,
				configurable: true,
			});
		},
	};
}

/** A `scrollTop` the test owns. */
function scrollPosition(initial: number) {
	let scrollTop = initial;
	return {
		get: () => scrollTop,
		set: (value: number) => {
			scrollTop = value;
		},
	};
}

/** An item's props that stub its offset in the scroller and its height. */
function stubItem(offsetTop: number, height: number) {
	return {
		[createAttachmentKey()]: (node: HTMLElement) => {
			Object.defineProperty(node, "offsetTop", { value: offsetTop, configurable: true });
			Object.defineProperty(node, "offsetHeight", { value: height, configurable: true });
		},
	};
}

describe("Select.ScrollArrow", () => {
	describe("while the pointer rests on it", () => {
		beforeEach(() => {
			vi.useFakeTimers({
				toFake: [
					"setTimeout",
					"clearTimeout",
					"setInterval",
					"clearInterval",
					"Date",
					"performance",
				],
			});
		});
		afterEach(() => {
			vi.useRealTimers();
		});

		/** Lets `ms` of fake time pass, then applies Svelte's updates. */
		async function rest(ms: number) {
			vi.advanceTimersByTime(ms);
			await settle();
		}

		/**
		 * Fake time, and a movement: the arrow scrolls 40 ms after a move that moved the pointer, and
		 * Playwright's WebKit reports no movement for its own moves.
		 */
		function hover(arrow: HTMLElement, direction: "up" | "down") {
			dispatch(arrow, "mousemove", { movementX: 0, movementY: direction === "down" ? 1 : -1 });
		}

		/**
		 * An open select with kept-mounted arrows around a scroller (its List, or its Popup with
		 * `popupScroller`) and items whose geometry is stubbed.
		 */
		async function setup(options: {
			initialScrollTop: number;
			scrollHeight?: number;
			clientHeight?: number;
			itemOffsets?: number[];
			itemHeight?: number;
			popupScroller?: boolean;
		}) {
			const {
				initialScrollTop,
				scrollHeight = 400,
				clientHeight = 200,
				itemOffsets = DEFAULT_ITEM_OFFSETS,
				itemHeight = 40,
				popupScroller = false,
			} = options;
			const position = scrollPosition(initialScrollTop);
			let scrollWrites = 0;
			const scroller = stubScroller(
				{ scrollHeight, clientHeight },
				{
					get: position.get,
					set: (value) => {
						scrollWrites += 1;
						position.set(value);
					},
				},
			);
			await render(SelectDemo, {
				open: true,
				openFixed: true,
				positionerProps: { alignItemWithTrigger: false },
				...(popupScroller ? { popupProps: scroller } : { listProps: scroller }),
				scrollUpArrowProps: { keepMounted: true },
				scrollDownArrowProps: { keepMounted: true },
				items: itemOffsets.map((offsetTop, index) => ({
					value: `item-${index}`,
					label: `Item ${index}`,
					props: stubItem(offsetTop, itemHeight),
				})),
			});
			await settle();
			// Collapsed, so the arrows' own height doesn't shift the edge each step is measured at.
			const upArrow = page.getByTestId("scroll-up").element() as HTMLElement;
			const downArrow = page.getByTestId("scroll-down").element() as HTMLElement;
			Object.defineProperty(downArrow, "offsetHeight", { value: 0, configurable: true });
			Object.defineProperty(upArrow, "offsetHeight", { value: 0, configurable: true });
			return {
				upArrow,
				downArrow,
				getScrollTop: position.get,
				getScrollWrites: () => scrollWrites,
			};
		}

		it.each([
			{
				direction: "down" as const,
				where: "the true bottom past a fractional gap",
				initialScrollTop: 19.5,
				scrollHeight: 100.5,
				clientHeight: 60,
				itemOffsets: [0, 40, 80],
				itemHeight: 20,
				expected: 40.5,
			},
			{
				direction: "down" as const,
				where: "the item ending just inside the view",
				initialScrollTop: 71.81818389892578,
				scrollHeight: 598,
				clientHeight: 440,
				itemOffsets: [32, 64, 96, 128, 160, 192, 224, 256, 336, 368, 400, 432, 448, 480, 512, 544],
				itemHeight: 32,
				expected: 104,
			},
			{
				direction: "down" as const,
				where: "the bottom, past the last item",
				initialScrollTop: 390,
				scrollHeight: 600,
				clientHeight: 200,
				itemOffsets: DEFAULT_ITEM_OFFSETS,
				itemHeight: 40,
				expected: 400,
			},
			{
				direction: "up" as const,
				where: "the item starting just inside the view",
				initialScrollTop: 72.18181610107422,
				scrollHeight: 598,
				clientHeight: 440,
				itemOffsets: [32, 71.5, 110, 142],
				itemHeight: 32,
				expected: 32,
			},
			{
				direction: "up" as const,
				where: "the very top with no earlier item",
				initialScrollTop: 100,
				scrollHeight: 600,
				clientHeight: 200,
				itemOffsets: [300, 340, 380],
				itemHeight: 40,
				expected: 0,
			},
		])("steps the list $direction to $where", async ({ direction, expected, ...geometry }) => {
			const { downArrow, upArrow, getScrollTop } = await setup(geometry);

			hover(direction === "down" ? downArrow : upArrow, direction);
			await rest(40);

			expect(getScrollTop()).toBe(expected);
		});

		it("doesn't start for a mouse move that didn't move the pointer", async () => {
			const { downArrow, getScrollTop } = await setup({ initialScrollTop: 0 });

			// Browsers send a `mousemove` with no movement when content scrolls under a still pointer.
			dispatch(downArrow, "mousemove", { movementX: 0, movementY: 0 });
			await rest(400);

			expect(getScrollTop()).toBe(0);
		});

		it("doesn't put the next step off while the pointer keeps moving", async () => {
			const { downArrow, getScrollTop } = await setup({ initialScrollTop: 0 });

			dispatch(downArrow, "mousemove", { movementX: 0, movementY: 1 });
			await rest(30);
			// A second move before the first step must not restart its timer.
			dispatch(downArrow, "mousemove", { movementX: 1, movementY: 1 });
			await rest(15);

			expect(getScrollTop()).toBe(40);
		});

		it("stops once the pointer leaves the arrow", async () => {
			const { downArrow, getScrollTop } = await setup({ initialScrollTop: 0 });
			hover(downArrow, "down");
			await rest(40);
			expect(getScrollTop()).toBe(40);

			dispatch(downArrow, "mouseleave");
			await rest(400);

			expect(getScrollTop()).toBe(40);
		});

		it("snaps a sub-pixel offset to the top edge, then stops writing", async () => {
			const { upArrow, getScrollTop, getScrollWrites } = await setup({ initialScrollTop: 0.4 });
			hover(upArrow, "up");
			await rest(40);
			expect(getScrollTop()).toBe(0);
			const writesAtEdge = getScrollWrites();

			// At the edge the steps stop instead of writing every 40 ms.
			await rest(400);

			expect(getScrollTop()).toBe(0);
			expect(getScrollWrites()).toBe(writesAtEdge);
		});

		it("scrolls the popup itself when there is no Select.List", async () => {
			const { downArrow, getScrollTop } = await setup({
				initialScrollTop: 0,
				popupScroller: true,
			});

			hover(downArrow, "down");
			await rest(40);

			expect(getScrollTop()).toBe(40);
		});

		it.each(["up" as const, "down" as const])(
			"shows the %s arrow of a popup with no items while it can scroll that way",
			async (direction) => {
				const initialScrollTop = 100;
				const { downArrow, upArrow, getScrollTop } = await setup({
					initialScrollTop,
					popupScroller: true,
					itemOffsets: [],
				});
				const arrow = direction === "down" ? downArrow : upArrow;

				hover(arrow, direction);
				await rest(40);

				// Midway through a scroller with no items to step through, the list stays where it is
				// and the arrow still shows.
				expect(getScrollTop()).toBe(initialScrollTop);
				expect(arrow).toHaveAttribute("data-visible");
			},
		);

		it("hides the arrow of a popup with no items once it is scrolled to that edge", async () => {
			const { downArrow } = await setup({
				initialScrollTop: 200,
				popupScroller: true,
				itemOffsets: [],
			});

			hover(downArrow, "down");
			await rest(40);

			expect(downArrow).not.toHaveAttribute("data-visible");
		});

		it("ignores the pointer when there is no popup to scroll", async () => {
			await render(SelectScrollArrowAlone);
			await settle();

			hover(page.getByTestId("scroll-down").element() as HTMLElement, "down");

			// With no popup there is nothing to scroll, and the steps stop.
			expect(() => vi.advanceTimersByTime(400)).not.toThrow();
		});
	});

	describe("as the list scrolls", () => {
		it("shows one arrow at a time for overlapping fractional scroll ranges", async () => {
			const position = scrollPosition(0.4);
			await render(SelectDemo, {
				open: true,
				openFixed: true,
				positionerProps: { alignItemWithTrigger: false },
				listProps: stubScroller({ scrollHeight: 60.6, clientHeight: 60 }, position),
				scrollUpArrowProps: { keepMounted: true },
				scrollDownArrowProps: { keepMounted: true },
				items: THREE,
			});
			const upArrow = page.getByTestId("scroll-up");
			const downArrow = page.getByTestId("scroll-down");
			await expect.element(upArrow).toHaveAttribute("data-visible");
			await expect.element(downArrow).not.toHaveAttribute("data-visible");

			position.set(0.2);
			// The list's geometry is stubbed: no real scroll moves it, so the scroll is dispatched.
			dispatch(listbox(), "scroll");

			// Both arrows follow the same scroll.
			await expect.element(downArrow).toHaveAttribute("data-visible");
			await expect.element(upArrow).not.toHaveAttribute("data-visible");
		});

		it("keeps a hidden arrow mounted while its exit animation runs", async ({ onTestFinished }) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
			injectStyle(`
				@keyframes select-scroll-arrow-close-test { to { opacity: 0; } }
				.animation-test-scroll-arrow[data-ending-style] {
					animation: select-scroll-arrow-close-test 100ms linear;
				}
			`);
			const position = scrollPosition(0);
			await render(SelectDemo, {
				open: true,
				openFixed: true,
				positionerProps: { alignItemWithTrigger: false },
				listProps: stubScroller({ scrollHeight: 100, clientHeight: 60 }, position),
				scrollDownArrowProps: { class: "animation-test-scroll-arrow" },
				items: THREE,
			});
			const arrow = page.getByTestId("scroll-down");
			await expect.element(arrow).toHaveAttribute("data-visible");

			position.set(40);
			// The list's geometry is stubbed: no real scroll moves it, so the scroll is dispatched.
			dispatch(listbox(), "scroll");

			await expect.element(arrow).toHaveAttribute("data-ending-style");
			await expect.poll(() => arrow.query()).toBe(null);
		});

		it("hides both arrows once the root's unmount() unmounts the popup", async () => {
			const screen = await render(SelectDemo, {
				rootProps: {
					onOpenChange: (open, details) => {
						if (!open) {
							details.preventUnmountOnClose();
						}
					},
				},
				positionerProps: { alignItemWithTrigger: false },
				listProps: stubScroller({ scrollHeight: 100, clientHeight: 50 }, scrollPosition(20)),
				scrollUpArrowProps: { keepMounted: true },
				scrollDownArrowProps: { keepMounted: true },
				items: [
					{ value: "one", label: "One" },
					{ value: "two", label: "Two" },
				],
			});
			await userEvent.click(trigger());
			await expect.element(listbox()).toBeVisible();
			// The list's geometry is stubbed: no real scroll moves it, so the scroll is dispatched.
			dispatch(listbox(), "scroll");
			const upArrow = page.getByText("▲");
			const downArrow = page.getByText("▼");
			await expect.element(upArrow).toHaveAttribute("data-visible");
			await expect.element(downArrow).toHaveAttribute("data-visible");

			await userEvent.click(trigger());
			await nextFrame();
			screen.component.unmount();

			await expect.element(upArrow).not.toHaveAttribute("data-visible");
			await expect.element(downArrow).not.toHaveAttribute("data-visible");
		});
	});
});
