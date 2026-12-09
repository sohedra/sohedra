// Drawer.VirtualKeyboardProvider and focus: a tapped input that redirects focus, the layout
// viewport that resizes for the keyboard (Chrome on iOS, Android), and sub-pixel overlaps.

import { createRawSnippet } from "svelte";
import { describe, expect, it, vi, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/index.js";

import { settle } from "../../kit/kit-frames.js";
import { createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import {
	defineScrollSize,
	instantScrollTo,
	mockResizableInnerHeight,
	mockSmallViewportHeight,
	mockVisualViewport,
	mockWindowInnerHeight,
	rectFrom,
} from "../../kit/kit-viewport.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";

const FIELD_BELOW_SPACER = createRawSnippet(() => ({
	render: () =>
		`<div style="display: contents"><div style="height: 900px"></div><input data-testid="input" type="text" /></div>`,
}));

const flushAnimationFrames = async (count: number) => {
	for (let index = 0; index < count; index += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
};
/** Waits out the delayed realign passes (4 × 150ms) a focus with the keyboard up schedules. */
const flushRealign = () => new Promise((resolve) => setTimeout(resolve, 700));

function pointAt(element: Element) {
	const original = document.elementFromPoint;
	document.elementFromPoint = () => element;
	return () => {
		document.elementFromPoint = original;
	};
}

function tap(target: HTMLElement) {
	fireTouch("touchstart", target, { touches: [createTouch(target, { clientX: 12, clientY: 34 })] });
	const touchEnd = createTouchEvent("touchend", {
		touches: [],
		changedTouches: [createTouch(target, { clientX: 12, clientY: 34 })],
	});
	target.dispatchEvent(touchEnd);
	return touchEnd;
}

function setup(options: { smallViewport?: boolean } = {}) {
	const innerHeight = mockResizableInnerHeight(800);
	const visualViewport = mockVisualViewport(800);
	const smallViewport = options.smallViewport ? mockSmallViewportHeight(800) : null;
	vi.useFakeTimers();
	onTestFinished(() => {
		vi.useRealTimers();
		smallViewport?.restore();
		visualViewport.restore();
		innerHeight.restore();
	});
	return { innerHeight, visualViewport, smallViewport: smallViewport! };
}

function mockScrollGeometry(scroll: HTMLElement, input: HTMLElement) {
	Object.defineProperties(scroll, {
		clientHeight: { configurable: true, value: 380 },
		scrollHeight: { configurable: true, value: 1200 },
	});
	// The shrunken viewport keeps the scroller above the keyboard.
	scroll.getBoundingClientRect = () => new DOMRect(0, 100, 320, 380);
	input.getBoundingClientRect = () => new DOMRect(0, 650 - scroll.scrollTop, 320, 40);
}

describe("Drawer.VirtualKeyboardProvider", () => {
	async function withKeyboard(
		height: number,
		run: (resize: (next: number) => void) => Promise<void>,
	) {
		const restoreInnerHeight = mockWindowInnerHeight(800);
		const visualViewport = mockVisualViewport(height);
		try {
			await run(visualViewport.resize);
		} finally {
			visualViewport.restore();
			restoreInnerHeight();
		}
	}

	it("clears inset and slack when the focused field is removed", () =>
		withKeyboard(500, async (resize) => {
			await render(DrawerKeyboardCase, { content: "small-scroll", initialFocus: false });
			const viewport = page.getByTestId("viewport").element();
			const scroll = page.getByTestId("scroll").element();
			const input = page.getByTestId("input").element() as HTMLElement;
			Object.defineProperties(scroll, {
				clientHeight: { configurable: true, value: 200 },
				scrollHeight: { configurable: true, value: 800 },
			});
			scroll.getBoundingClientRect = () => new DOMRect(0, 300, 320, 400);
			input.getBoundingClientRect = () => new DOMRect(0, 620, 320, 40);
			input.focus();
			resize(500);
			await settle();
			await vi.waitFor(() =>
				expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(10),
			);
			// The field leaves the drawer without a focusout.
			const contains = viewport.contains.bind(viewport);
			viewport.contains = (candidate) => (candidate === input ? false : contains(candidate));
			resize(490);
			await flushAnimationFrames(2);
			await settle();
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			expect(scroll.style.paddingBottom).toBe("10px");
		}));

	it("clears keyboard state when a tapped input redirects focus away", () =>
		withKeyboard(500, async () => {
			await render(DrawerKeyboardCase, { content: "redirect" });
			const viewport = page.getByTestId("viewport").element();
			const input = page.getByTestId("input").element() as HTMLElement;
			const other = page.getByTestId("other").element();
			// A consumer moves focus off the field the moment it focuses.
			input.addEventListener("focusin", () => other.focus());
			const restore = pointAt(input);
			try {
				tap(input);
				await flushRealign();
				await settle();
				expect(other).toHaveFocus();
				expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			} finally {
				restore();
			}
		}));

	it("clears keyboard state when a tapped input blurs itself", () =>
		withKeyboard(500, async () => {
			await render(DrawerKeyboardCase);
			const viewport = page.getByTestId("viewport").element() as HTMLElement;
			const scroll = page.getByTestId("scroll").element();
			const input = page.getByTestId("input").element() as HTMLElement;
			Object.defineProperties(scroll, {
				clientHeight: { configurable: true, value: 420 },
				scrollHeight: { configurable: true, value: 1200 },
			});
			scroll.getBoundingClientRect = () => new DOMRect(0, 300, 320, 420);
			input.getBoundingClientRect = () => new DOMRect(0, 650, 320, 40);
			// A consumer that opens its own picker blurs the field as it focuses.
			input.addEventListener("focusin", () => input.blur());
			const restore = pointAt(input);
			try {
				tap(input);
				await flushAnimationFrames(3);
				await settle();
				expect(input).not.toHaveFocus();
				expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
				expect(scroll.style.paddingBottom).toBe("20px");
				expect(scroll.style.scrollPaddingBottom).toBe("");
			} finally {
				restore();
			}
		}));

	it("does not focus a lift-point target outside the drawer", async () => {
		await render(DrawerKeyboardCase, { content: "input", initialFocus: false, outsideInput: true });
		const inside = page.getByTestId("input").element() as HTMLElement;
		const outside = page.getByTestId("outside").element();
		const restore = pointAt(outside);
		try {
			tap(inside);
			expect(inside).not.toHaveFocus();
			expect(outside).not.toHaveFocus();
		} finally {
			restore();
		}
	});
});

describe("Drawer.VirtualKeyboardProvider with a resized layout viewport", () => {
	describe("layout viewport resized for the keyboard (Chrome on iOS)", () => {
		const renderKeyboardDrawer = () => render(DrawerKeyboardCase);

		it("applies no keyboard inset or slack when the small viewport follows the keyboard", async () => {
			const { innerHeight, visualViewport, smallViewport } = setup({ smallViewport: true });
			await renderKeyboardDrawer();

			const viewport = page.getByTestId("viewport").element() as HTMLElement;
			const scroll = page.getByTestId("scroll").element();
			const input = page.getByTestId("input").element() as HTMLElement;

			// The scroller lays out inside the layout viewport; against the full-height one, the
			// keyboard would overlap its bottom 220px.
			scroll.getBoundingClientRect = () => new DOMRect(0, window.innerHeight - 500, 320, 420);

			input.focus();
			smallViewport.set(500);
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			expect(scroll.style.paddingBottom).toBe("20px");

			innerHeight.resize(650);
			vi.advanceTimersToNextFrame();
			await settle();
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			expect(scroll.style.paddingBottom).toBe("20px");
		});

		it("aligns the focused field once the layout viewport has shrunk to the visual viewport", async () => {
			const { innerHeight, visualViewport } = setup();
			await renderKeyboardDrawer();

			const viewport = page.getByTestId("viewport").element();
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;

			mockScrollGeometry(scroll, input);
			scroll.scrollTo = ((options?: ScrollToOptions | number) => {
				if (typeof options === "object" && options?.top !== undefined) {
					scroll.scrollTop = options.top;
				}
			}) as typeof scroll.scrollTo;

			// The visual viewport shrinks first; the layout viewport follows a frame later.
			// No reveal of the browser's own: WebKit's lands a frame or more later and would undo the
			// alignment under test.
			input.focus({ preventScroll: true });
			scroll.scrollTop = 0;
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			innerHeight.resize(500);
			await vi.advanceTimersByTimeAsync(200);
			await settle();

			const inputRect = input.getBoundingClientRect();
			expect((inputRect.top + inputRect.bottom) / 2).toBeCloseTo((100 + 480) / 2, 0);
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			expect(scroll.style.paddingBottom).toBe("20px");
		});

		it("scrolls the focused field once the layout viewport reaches the visual viewport", async () => {
			const { innerHeight, visualViewport, smallViewport } = setup({ smallViewport: true });
			await renderKeyboardDrawer();

			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;

			mockScrollGeometry(scroll, input);
			const scrollToSpy = vi.spyOn(scroll, "scrollTo").mockImplementation(() => {});

			input.focus();
			smallViewport.set(500);
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			// The layout viewport can pause on its way down.
			innerHeight.resize(700);
			vi.advanceTimersToNextFrame();
			await settle();
			innerHeight.resize(600);
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			await settle();
			expect(scrollToSpy).not.toHaveBeenCalled();

			innerHeight.resize(500);
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			await settle();
			expect(scrollToSpy).toHaveBeenCalledTimes(1);
		});

		it("waits for the layout viewport to grow to a shorter keyboard before scrolling", async () => {
			const { innerHeight, visualViewport, smallViewport } = setup({ smallViewport: true });
			await renderKeyboardDrawer();

			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;

			mockScrollGeometry(scroll, input);
			const scrollToSpy = vi.spyOn(scroll, "scrollTo").mockImplementation(() => {});

			input.focus();
			smallViewport.set(500);
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			innerHeight.resize(500);
			await vi.advanceTimersByTimeAsync(2000);
			await settle();
			expect(scrollToSpy).toHaveBeenCalledTimes(1);
			scrollToSpy.mockClear();

			// The keyboard gets shorter while staying open; the layout viewport follows later.
			smallViewport.set(540);
			visualViewport.resize(540);
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			await settle();
			expect(scrollToSpy).not.toHaveBeenCalled();

			innerHeight.resize(540);
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			await settle();
			expect(scrollToSpy).toHaveBeenCalledTimes(1);
		});

		it("does not treat a plain resize of both viewports as the software keyboard", async () => {
			const { innerHeight, visualViewport } = setup();
			await renderKeyboardDrawer();

			const viewport = page.getByTestId("viewport").element() as HTMLElement;
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;

			mockScrollGeometry(scroll, input);
			const scrollToSpy = vi.spyOn(scroll, "scrollTo").mockImplementation(() => {});

			input.focus();
			await vi.advanceTimersByTimeAsync(100);
			await settle();

			// A window resize (or rotation) moves both viewports together.
			visualViewport.resize(500);
			innerHeight.resize(500);
			await vi.advanceTimersByTimeAsync(200);
			await settle();

			expect(scrollToSpy).not.toHaveBeenCalled();
			expect(["", "0px"]).toContain(viewport.style.getPropertyValue("--drawer-keyboard-inset"));
			expect(scroll.style.paddingBottom).toBe("20px");
		});

		it("clears the keyboard inset and slack once the layout viewport catches up with the visual viewport", async () => {
			const { innerHeight, visualViewport } = setup();
			await renderKeyboardDrawer();

			const viewport = page.getByTestId("viewport").element() as HTMLElement;
			const scroll = page.getByTestId("scroll").element();
			const input = page.getByTestId("input").element() as HTMLElement;

			// The keyboard overlaps the scroller's bottom 220px.
			let scrollBottom = 720;
			scroll.getBoundingClientRect = () => new DOMRect(0, scrollBottom - 420, 320, 420);

			// Let the alignment passes finish so only the resize can re-measure.
			input.focus();
			visualViewport.resize(500);
			await vi.advanceTimersByTimeAsync(2000);
			await settle();
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("300px");
			expect(scroll.style.paddingBottom).toBe("240px");

			// The layout viewport catches up and the fixed drawer lays out inside it.
			scrollBottom = 480;
			innerHeight.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
			expect(scroll.style.paddingBottom).toBe("20px");
		});

		it("preserves native taps while the keyboard is open and refocuses once it closes", async () => {
			const { innerHeight, visualViewport } = setup();
			await renderKeyboardDrawer();

			const input = page.getByTestId("input").element() as HTMLElement;

			const tap = async () => {
				fireTouch("touchstart", input, {
					touches: [createTouch(input, { clientX: 0, clientY: 0 })],
				});
				const touchEnd = createTouchEvent("touchend", {
					touches: [],
					changedTouches: [createTouch(input, { clientX: 0, clientY: 0 })],
				});
				input.dispatchEvent(touchEnd);
				await settle();
				return touchEnd;
			};

			input.focus();
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			await settle();
			innerHeight.resize(500);
			await vi.advanceTimersByTimeAsync(200);
			await settle();

			const focusSpy = vi.spyOn(input, "focus");
			const original = document.elementFromPoint;
			document.elementFromPoint = () => input;
			onTestFinished(() => {
				document.elementFromPoint = original;
			});

			// The overlap is gone, but the keyboard is still open.
			expect((await tap()).defaultPrevented).toBe(false);
			expect(focusSpy).not.toHaveBeenCalled();

			visualViewport.resize(800);
			innerHeight.resize(800);
			await vi.advanceTimersByTimeAsync(200);
			await settle();

			expect((await tap()).defaultPrevented).toBe(true);
			expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
		});
	});

	describe("layout viewport resized for the keyboard (Android)", () => {
		/** Real frames, a layout and a visual viewport of 800px, and Android as `android` says. */
		function setupAndroid(android: boolean) {
			const spy = vi.spyOn(userAgent.os, "android", "get").mockReturnValue(android);
			const innerHeight = mockResizableInnerHeight(800);
			const visualViewport = mockVisualViewport(800);
			onTestFinished(() => {
				visualViewport.restore();
				innerHeight.restore();
				spy.mockRestore();
			});
			return { innerHeight, visualViewport };
		}

		/** A 420px Drawer.Content whose bottom is at `bottom`, a field 650px down its content. */
		async function renderField(bottom = 720) {
			await render(DrawerKeyboardCase, {
				content: "content-body",
				contentStyle: "height: 420px; overflow-y: auto",
				body: FIELD_BELOW_SPACER,
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;
			defineScrollSize(scroll, 420, 1200);
			scroll.getBoundingClientRect = () => rectFrom(bottom - 420, bottom);
			input.getBoundingClientRect = () => rectFrom(650 - scroll.scrollTop, 690 - scroll.scrollTop);
			// Each alignment scroll, applied at once.
			instantScrollTo(scroll);
			const scrollTo = vi.spyOn(scroll, "scrollTo");
			const tops = () => scrollTo.mock.calls.map(([options]) => options);
			return { scroll, input, tops };
		}

		it.each([
			{
				name: "reveals a covered field when the keyboard shrinks the layout viewport on Android",
				android: true,
				expected: [206],
			},
			{
				name: "does not treat a shrinking layout viewport as the keyboard elsewhere",
				android: false,
				expected: [],
			},
		])("$name", async ({ android, expected }) => {
			const { innerHeight, visualViewport } = setupAndroid(android);
			const { input, tops } = await renderField();

			input.focus({ preventScroll: true });
			// `interactive-widget=resizes-content`: both viewports shrink together.
			innerHeight.resize(500);
			visualViewport.resize(500);
			await flushAnimationFrames(10);

			expect(tops()).toEqual(expected.map((top) => expect.objectContaining({ top })));
		});

		it("does not treat a rotation as the keyboard on Android", async () => {
			const { innerHeight, visualViewport } = setupAndroid(true);
			const width = Object.getOwnPropertyDescriptor(window, "innerWidth");
			onTestFinished(() => {
				if (width) {
					Object.defineProperty(window, "innerWidth", width);
				}
			});
			const { input, tops } = await renderField();

			input.focus({ preventScroll: true });
			Object.defineProperty(window, "innerWidth", {
				configurable: true,
				value: window.innerWidth + 400,
			});
			innerHeight.resize(500);
			visualViewport.resize(500);
			await flushAnimationFrames(10);

			expect(tops()).toEqual([]);
		});

		// A sub-pixel overlap is rounding, not the keyboard covering anything.
		it.each([
			{ name: "adds no scroll slack for a sub-pixel overlap", bottom: 500.4, expected: "" },
			{ name: "adds scroll slack for an overlap above a pixel", bottom: 502, expected: "18px" },
			{
				name: "adds no scroll slack for a sub-pixel overlap of a keyboard over the page",
				bottom: 500.4,
				expected: "",
				overlays: true,
			},
		])("$name", async ({ bottom, expected, overlays = false }) => {
			const { innerHeight, visualViewport } = setupAndroid(true);
			const { scroll, input } = await renderField(bottom);
			expect(scroll.style.paddingBottom).toBe("");

			input.focus({ preventScroll: true });
			// A keyboard over the page leaves the layout viewport as it is.
			if (!overlays) {
				innerHeight.resize(500);
			}
			visualViewport.resize(500);
			await flushAnimationFrames(10);

			expect(scroll.style.paddingBottom).toBe(expected);
		});
	});
});
