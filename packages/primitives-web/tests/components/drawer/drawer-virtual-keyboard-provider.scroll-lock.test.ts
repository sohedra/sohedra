// Drawer.VirtualKeyboardProvider and scrolling: two fields in the scrollable body, the alignment
// scroll that waits for geometry to settle, a realign, and the page scroll restore.

import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { settle } from "../../kit/kit-frames.js";
import { createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import {
	defineScrollSize,
	instantScrollTo,
	mockVisualViewport,
	mockWindowInnerHeight,
	rectFrom,
} from "../../kit/kit-viewport.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup.trim() }));
const SCROLL_STYLE = "height: 420px; overflow-y: auto; padding-bottom: 20px";

/** An 800px layout viewport and a visual viewport of `height`, restored after the test. */
function keyboardViewport(height = 800) {
	const restoreInnerHeight = mockWindowInnerHeight(800);
	const visualViewport = mockVisualViewport(height);
	onTestFinished(() => {
		visualViewport.restore();
		restoreInnerHeight();
	});
	return visualViewport;
}

function useFakeTimers() {
	vi.useFakeTimers();
	onTestFinished(() => {
		vi.useRealTimers();
	});
}

/** A 40px field `top` px down the scroll container's content. */
function placeField(field: HTMLElement, scroll: HTMLElement, top: number) {
	field.getBoundingClientRect = () => rectFrom(top - scroll.scrollTop, top + 40 - scroll.scrollTop);
}

function expectCentered(field: HTMLElement, scroll: HTMLElement, keyboardHeight: number) {
	const scrollRect = scroll.getBoundingClientRect();
	const fieldRect = field.getBoundingClientRect();
	const fieldCenter = (fieldRect.top + fieldRect.bottom) / 2;
	expect(fieldCenter).toBeCloseTo((scrollRect.top + keyboardHeight) / 2, 0);
}

const TWO_FIELDS_IN_BODY = html(`
	<div style="display: contents">
		<input data-testid="first" type="text" />
		<div style="height: 900px"></div>
		<input data-testid="second" type="text" />
	</div>
`);

describe("Drawer.VirtualKeyboardProvider", () => {
	describe("two fields in the scrollable body", () => {
		async function renderTwoFields() {
			await render(DrawerKeyboardCase, {
				content: "content-body",
				contentStyle: SCROLL_STYLE,
				body: TWO_FIELDS_IN_BODY,
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const first = page.getByTestId("first").element() as HTMLElement;
			const second = page.getByTestId("second").element() as HTMLElement;
			defineScrollSize(scroll, 420, 1200);
			// `first` sits at the center of the visible band above the keyboard.
			placeField(first, scroll, 380);
			placeField(second, scroll, 650);
			return { scroll, first, second };
		}

		it("centers a field focused without a tap inside the scrollable body", async () => {
			const visualViewport = keyboardViewport();
			const { scroll, first, second } = await renderTwoFields();
			scroll.getBoundingClientRect = () => rectFrom(300, 720);
			instantScrollTo(scroll);

			// No reveal of the browser's own: WebKit's lands a frame or more later and would undo the
			// alignment under test.
			first.focus({ preventScroll: true });
			scroll.scrollTop = 0;
			visualViewport.resize(500);
			await settle();

			// The iOS keyboard's next-field arrow: focus moves with no touch events.
			second.focus();
			await settle();

			await vi.waitFor(() => expectCentered(second, scroll, 500));
		});

		it("does not restart a progressing or settled reduced-motion alignment scroll", async () => {
			const visualViewport = keyboardViewport();
			const matchMediaSpy = vi
				.spyOn(window, "matchMedia")
				.mockImplementation(
					(query) => ({ matches: query === "(prefers-reduced-motion: reduce)" }) as MediaQueryList,
				);
			onTestFinished(() => matchMediaSpy.mockRestore());
			useFakeTimers();

			const { scroll, first, second } = await renderTwoFields();
			scroll.getBoundingClientRect = () => rectFrom(300, 720);
			const scrollToSpy = vi.fn();
			scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

			// Without the browser's own scroll into view: WebKit's can land after the test sets
			// `scrollTop`.
			first.focus({ preventScroll: true });
			visualViewport.resize(500);
			await settle();

			scrollToSpy.mockClear();

			second.focus({ preventScroll: true });
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			await settle();

			expect(scrollToSpy).toHaveBeenCalledWith({ top: 270, behavior: "auto" });

			scroll.scrollTop = 100;
			await vi.advanceTimersByTimeAsync(150);
			await settle();
			expect(scrollToSpy).toHaveBeenCalledTimes(1);

			scroll.scrollTop = 270;
			await vi.runAllTimersAsync();
			await settle();

			expect(scroll.scrollTop).toBe(270);
			expect(scrollToSpy).toHaveBeenCalledTimes(1);
		});

		it("re-issues the alignment scroll when a delayed realign pass finds it stalled", async () => {
			const visualViewport = keyboardViewport();
			const { scroll, first, second } = await renderTwoFields();
			scroll.getBoundingClientRect = () => rectFrom(300, 720);
			// The mock never moves: a smooth scroll canceled by WebKit's native reveal resolution.
			const scrollToSpy = vi.fn();
			scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

			first.focus();
			visualViewport.resize(500);
			await settle();

			scrollToSpy.mockClear();

			second.focus();
			await settle();

			await vi.waitFor(() => expect(scrollToSpy.mock.calls.length).toBeGreaterThanOrEqual(2));
			expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 270 }));
		});

		it("stops pending realignment once the user starts scrolling while geometry is changing", async () => {
			const visualViewport = keyboardViewport();
			useFakeTimers();
			const { scroll, first, second } = await renderTwoFields();
			let scrollBottom = 380;
			scroll.getBoundingClientRect = () => rectFrom(300, scrollBottom);
			// The mock never moves; a user scroll stops at a stationary position the same way, so a
			// pointer going down must cancel the passes.
			const scrollToSpy = vi.fn();
			scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

			first.focus();
			visualViewport.resize(500);
			await settle();

			scrollToSpy.mockClear();

			second.focus();
			// Let the first settle check observe the squeezed body before the user takes over.
			vi.advanceTimersToNextFrame();
			scroll.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

			// The body keeps expanding after pointer-down, then the destination settles.
			for (const bottom of [400, 440, 480, 480]) {
				scrollBottom = bottom;
				vi.advanceTimersToNextFrame();
			}

			await vi.runAllTimersAsync();
			await settle();

			// Pointer-down cancels both the pending frame alignment and the delayed passes.
			expect(scrollToSpy).not.toHaveBeenCalled();
		});
	});

	it("defers the alignment scroll until the destination stops moving", async () => {
		const visualViewport = keyboardViewport();
		useFakeTimers();
		await render(DrawerKeyboardCase, {
			content: "content-body",
			contentStyle: "height: 420px; overflow-y: auto",
			body: html(`
				<div style="display: contents">
					<div style="height: 900px"></div>
					<input data-testid="input" type="text" />
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		const input = page.getByTestId("input").element() as HTMLElement;
		defineScrollSize(scroll, 420, 1200);
		// The scroller's bottom edge moves after focus: squeezed at first, settled a frame later.
		let scrollBottom = 380;
		scroll.getBoundingClientRect = () => rectFrom(300, scrollBottom);
		placeField(input, scroll, 650);
		const scrollToSpy = vi.fn((options?: ScrollToOptions | number) => {
			if (typeof options === "object" && options?.top !== undefined) {
				scroll.scrollTop = options.top;
			}
		});
		scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

		visualViewport.resize(500);
		await settle();
		// Without the browser's own scroll into view: WebKit's can land after the alignment's.
		input.focus({ preventScroll: true });
		await settle();

		// Let the first alignment check measure the squeezed geometry, then settle it.
		vi.advanceTimersToNextFrame();
		scrollBottom = 480;
		await vi.runAllTimersAsync();
		await settle();

		// Squeezed: band [316, 364] → scrollTop 330. Settled: band [316, 464] → scrollTop 280.
		expect(scroll.scrollTop).toBe(280);
		expect(scrollToSpy).toHaveBeenCalledTimes(1);
		expect(scrollToSpy).not.toHaveBeenCalledWith(expect.objectContaining({ top: 330 }));
	});

	it("eventually aligns when geometry never settles", async () => {
		keyboardViewport(500);
		useFakeTimers();
		await render(DrawerKeyboardCase, {
			content: "body",
			initialFocus: false,
			body: html(`
				<div data-testid="scroll" style="height: 420px; overflow-y: auto">
					<input data-testid="input" type="text" />
				</div>
			`),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		const input = page.getByTestId("input").element();
		let geometryTick = 0;
		defineScrollSize(scroll, 420, 1200);
		scroll.getBoundingClientRect = () => {
			geometryTick += 1;
			const top = geometryTick % 2 === 0 ? 100 : 200;
			return rectFrom(top, top + 300);
		};
		input.getBoundingClientRect = () => rectFrom(650, 690);
		const scrollToSpy = vi.fn();
		scroll.scrollTo = scrollToSpy as unknown as typeof scroll.scrollTo;

		input.focus();
		for (let index = 0; index < 65; index += 1) {
			vi.advanceTimersToNextFrame();
		}
		await settle();

		expect(scrollToSpy).toHaveBeenCalledTimes(1);
	});

	it("realigns a tapped field in the scrollable body when the keyboard is already open for a field outside it", async () => {
		const visualViewport = keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "content-body",
			contentStyle: "height: 420px; overflow-y: auto",
			body: html(`
				<div style="display: contents">
					<div style="height: 900px"></div>
					<textarea data-testid="textarea"></textarea>
				</div>
			`),
			after: html(`<div><input data-testid="footer-input" type="text" /></div>`),
		});

		const scroll = page.getByTestId("scroll").element() as HTMLElement;
		const textarea = page.getByTestId("textarea").element() as HTMLElement;
		const footerInput = page.getByTestId("footer-input").element();
		defineScrollSize(scroll, 420, 1200);
		// The scroller is squeezed while the footer field holds focus and expands back over a CSS
		// transition once focus moves into the body.
		let scrollBottom = 380;
		scroll.getBoundingClientRect = () => rectFrom(100, scrollBottom);
		placeField(textarea, scroll, 650);
		instantScrollTo(scroll);

		footerInput.focus();
		visualViewport.resize(500);
		await settle();

		const original = document.elementFromPoint;
		document.elementFromPoint = () => textarea;
		onTestFinished(() => {
			document.elementFromPoint = original;
		});

		fireTouch("touchstart", textarea, {
			touches: [createTouch(textarea, { clientX: 24, clientY: 300 })],
		});
		textarea.dispatchEvent(
			createTouchEvent("touchend", {
				touches: [],
				changedTouches: [createTouch(textarea, { clientX: 24, clientY: 300 })],
			}),
		);
		await settle();

		expect(textarea).toHaveFocus();

		// The frame-scheduled pass centers against the squeezed geometry: band [116, 364] → center
		// 240, textarea center 670 → scrollTop 430.
		await vi.waitFor(() => expect(scroll.scrollTop).toBe(430));

		// The footer's transition settles; only the delayed realign passes see the expanded scroller.
		scrollBottom = 480;

		await vi.waitFor(() => {
			const scrollRect = scroll.getBoundingClientRect();
			const textareaRect = textarea.getBoundingClientRect();
			const textareaCenter = (textareaRect.top + textareaRect.bottom) / 2;
			expect(textareaCenter).toBeCloseTo(
				(scrollRect.top + Math.min(scrollRect.bottom, 500)) / 2,
				0,
			);
		});
	});

	it("does not blur and re-focus for focus changes while the keyboard is closed", async () => {
		keyboardViewport();
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<input data-testid="first" type="text" />
					<input data-testid="second" type="text" />
				</div>
			`),
		});

		const first = page.getByTestId("first").element() as HTMLElement;
		const second = page.getByTestId("second").element();

		first.focus();
		await settle();

		const blurSpy = vi.spyOn(second, "blur");
		const focusSpy = vi.spyOn(second, "focus");

		second.focus();
		await settle();

		expect(blurSpy).not.toHaveBeenCalled();
		expect(focusSpy).toHaveBeenCalledTimes(1);
		expect(second).toHaveFocus();
	});

	describe("page scroll restore", () => {
		async function scrollPage(modal: boolean) {
			const visualViewport = keyboardViewport();
			const originalScrollY = Object.getOwnPropertyDescriptor(window, "scrollY");
			onTestFinished(() => {
				if (originalScrollY) {
					Object.defineProperty(window, "scrollY", originalScrollY);
				}
			});
			await render(DrawerKeyboardCase, { content: "input", modal });
			const input = page.getByTestId("input").element();

			input.focus();
			visualViewport.resize(500);
			await settle();

			const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
			onTestFinished(() => scrollToSpy.mockRestore());
			// WebKit's native reveal scroll escaping the scroll lock.
			Object.defineProperty(window, "scrollY", { configurable: true, value: 120 });
			window.dispatchEvent(new Event("scroll"));
			return scrollToSpy;
		}

		it("restores the page scroll position when a modal drawer page scrolls while the keyboard is open", async () => {
			const scrollToSpy = await scrollPage(true);
			// Instantly, so the following measurements read the resting page.
			expect(scrollToSpy).toHaveBeenCalledWith({ left: 0, top: 0, behavior: "instant" });
		});

		it("does not restore the page scroll position for a non-modal drawer", async () => {
			const scrollToSpy = await scrollPage(false);
			expect(scrollToSpy).not.toHaveBeenCalled();
		});
	});
});
