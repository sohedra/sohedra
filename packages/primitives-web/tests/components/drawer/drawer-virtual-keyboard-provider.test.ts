// Drawer.VirtualKeyboardProvider: the scroll slack, inset and release around a virtual keyboard, the
// taps it leaves native, contentEditable, no visual viewport, and the alignment on Android.

import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/index.js";

import { settle } from "../../kit/kit-frames.js";
import { firePointer, createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import {
	defineScrollSize,
	instantScrollTo,
	mockVisualViewport,
	mockWindowInnerHeight,
	rectFrom,
} from "../../kit/kit-viewport.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup.trim() }));

const flushAnimationFrames = async (count: number) => {
	for (let index = 0; index < count; index += 1) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
};

const rect = (top: number, height: number) => new DOMRect(0, top, 320, height);

function stubScroll(scroll: HTMLElement, input: HTMLElement, followScroll = false) {
	Object.defineProperties(scroll, {
		clientHeight: { configurable: true, value: 420 },
		scrollHeight: { configurable: true, value: 1200 },
	});
	scroll.getBoundingClientRect = () => rect(300, 420);
	input.getBoundingClientRect = () => rect(650 - (followScroll ? scroll.scrollTop : 0), 40);
	// Apply the alignment scroll at once instead of animating it.
	scroll.scrollTo = ((options?: ScrollToOptions | number) => {
		if (typeof options === "object" && options?.top !== undefined) {
			scroll.scrollTop = options.top;
		}
	}) as typeof scroll.scrollTo;
}

describe("Drawer.VirtualKeyboardProvider", () => {
	describe("keyboard alignment", () => {
		async function renderWithKeyboard(props: Record<string, unknown> = {}) {
			const restoreInnerHeight = mockWindowInnerHeight(800);
			const visualViewport = mockVisualViewport(800);
			const result = await render(DrawerKeyboardCase, props);
			return {
				...result,
				visualViewport,
				restore() {
					visualViewport.restore();
					restoreInnerHeight();
				},
			};
		}

		it("compensates for keyboard overlap without adding extra spacing and centers the focused input", async () => {
			const { visualViewport, restore } = await renderWithKeyboard();
			try {
				const scroll = page.getByTestId("scroll").element() as HTMLElement;
				const input = page.getByTestId("input").element() as HTMLElement;
				stubScroll(scroll, input, true);
				// No reveal of the browser's own: WebKit's lands a frame or more later and would undo the
				// alignment under test.
				input.focus({ preventScroll: true });
				scroll.scrollTop = 0;
				visualViewport.resize(500);
				await settle();
				await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe("240px"));
				expect(scroll.style.scrollPaddingBottom).not.toBe("");
				expect(scroll.style.overflowAnchor).toBe("none");
				await vi.waitFor(() => {
					const inputRect = input.getBoundingClientRect();
					const inputCenter = (inputRect.top + inputRect.bottom) / 2;
					expect(inputCenter).toBeCloseTo((300 + 500) / 2, 0);
				});
				expect(
					(page.getByTestId("viewport").element() as HTMLElement).style.getPropertyValue(
						"--drawer-keyboard-inset",
					),
				).toBe("300px");

				input.blur();
				await settle();
				await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe("20px"));
				expect(scroll.style.scrollPaddingBottom).toBe("");
				expect(scroll.style.overflowAnchor).toBe("auto");
			} finally {
				restore();
			}
		});

		it("tops the scroll container padding up to the visibility margin below the overlap", async () => {
			const { visualViewport, restore } = await renderWithKeyboard({ paddingBottom: "0px" });
			try {
				const scroll = page.getByTestId("scroll").element() as HTMLElement;
				stubScroll(scroll, page.getByTestId("input").element() as HTMLElement);
				page.getByTestId("input").element().focus();
				visualViewport.resize(500);
				await settle();
				// 220px of overlap plus the 16px margin the container's own padding doesn't cover.
				await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe("236px"));
				page.getByTestId("input").element().blur();
				await settle();
				await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe("0px"));
			} finally {
				restore();
			}
		});

		it("does not add keyboard scroll slack by default", async () => {
			const { visualViewport, restore } = await renderWithKeyboard({ provider: false });
			try {
				const scroll = page.getByTestId("scroll").element();
				// WebKit reveals a focused field in its scroll container after the focus call
				// returns, so the field is focused without the browser's own scroll.
				page.getByTestId("input").element().focus({ preventScroll: true });
				scroll.scrollTop = 0;
				visualViewport.resize(500);
				await settle();
				await flushAnimationFrames(2);
				expect(scroll.style.paddingBottom).toBe("20px");
				expect(scroll.style.scrollPaddingBottom).toBe("");
				expect(scroll.scrollTop).toBe(0);
			} finally {
				restore();
			}
		});

		it("restores keyboard scroll slack when the drawer closes", async () => {
			const { visualViewport, restore, rerender } = await renderWithKeyboard();
			try {
				const scroll = page.getByTestId("scroll").element() as HTMLElement;
				stubScroll(scroll, page.getByTestId("input").element() as HTMLElement);
				page.getByTestId("input").element().focus();
				visualViewport.resize(500);
				await settle();
				await vi.waitFor(() =>
					expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20),
				);
				expect(scroll.style.overflowAnchor).toBe("none");
				await rerender({ open: false });
				await vi.waitFor(() => expect(scroll.style.paddingBottom).toBe("20px"));
				expect(scroll.style.scrollPaddingBottom).toBe("");
				expect(scroll.style.overflowAnchor).toBe("auto");
			} finally {
				restore();
			}
		});

		it.each([false, true])(
			"releases keyboard inset and scroll slack after focus leaves the field (pointerdown: %s)",
			async (pointerDown) => {
				const { visualViewport, restore } = await renderWithKeyboard();
				try {
					const viewport = page.getByTestId("viewport").element();
					const scroll = page.getByTestId("scroll").element();
					const item = page.getByTestId("item").element();
					scroll.getBoundingClientRect = () => rect(300, 420);
					page.getByTestId("input").element().focus();
					visualViewport.resize(500);
					await settle();
					await vi.waitFor(() =>
						expect(Number.parseFloat(scroll.style.paddingBottom)).toBeGreaterThan(20),
					);
					const paddingBottom = scroll.style.paddingBottom;
					const inset = viewport.style.getPropertyValue("--drawer-keyboard-inset");
					// A tap's mousedown moves focus: nothing under the finger may move synchronously.
					if (pointerDown) {
						window.addEventListener("pointerdown", () => item.focus(), {
							capture: true,
							once: true,
						});
						firePointer(item, "pointerdown", { timeStamp: 1 });
					} else {
						item.focus();
					}
					expect(scroll.style.paddingBottom).toBe(paddingBottom);
					expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe(inset);
					await flushAnimationFrames(1);
					await settle();
					expect(scroll.style.paddingBottom).toBe("20px");
					expect(viewport.style.getPropertyValue("--drawer-keyboard-inset")).toBe("0px");
				} finally {
					restore();
				}
			},
		);

		it("does not add keyboard scroll slack while pinch-zoomed", async () => {
			const { visualViewport, restore } = await renderWithKeyboard();
			try {
				const scroll = page.getByTestId("scroll").element() as HTMLElement;
				stubScroll(scroll, page.getByTestId("input").element() as HTMLElement);
				visualViewport.setScale(2);
				page.getByTestId("input").element().focus();
				visualViewport.resize(500);
				await settle();
				await flushAnimationFrames(2);
				expect(scroll.style.paddingBottom).toBe("20px");
			} finally {
				restore();
			}
		});
	});

	it("does not align inputs when visualViewport is unavailable", async () => {
		const original = Object.getOwnPropertyDescriptor(window, "visualViewport");
		Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined });
		try {
			await render(DrawerKeyboardCase, { content: "input", initialFocus: false });
			page.getByTestId("input").element().focus();
			await flushAnimationFrames(2);
			await settle();
			expect(
				page.getByTestId("viewport").element().style.getPropertyValue("--drawer-keyboard-inset"),
			).toBe("0px");
		} finally {
			if (original) {
				Object.defineProperty(window, "visualViewport", original);
			}
		}
	});

	describe("tap to focus", () => {
		function pointAt(element: Element) {
			const original = document.elementFromPoint;
			document.elementFromPoint = () => element;
			return () => {
				document.elementFromPoint = original;
			};
		}

		async function tap(target: HTMLElement, options: { start?: boolean } = {}) {
			if (options.start !== false) {
				fireTouch("touchstart", target, {
					touches: [createTouch(target, { clientX: 12, clientY: 34 })],
				});
			}
			const touchEnd = createTouchEvent("touchend", {
				touches: [],
				changedTouches: [createTouch(target, { clientX: 12, clientY: 34 })],
			});
			target.dispatchEvent(touchEnd);
			await settle();
			return touchEnd;
		}

		it("focuses an unfocused keyboard input on touchend without page scroll", async () => {
			await render(DrawerKeyboardCase, { content: "input" });
			const input = page.getByTestId("input").element() as HTMLInputElement;
			input.style.cssText = "opacity: 0.5; transform: scale(1); transition: opacity 1s";
			const focus = vi.spyOn(input, "focus");
			const clicks: MouseEvent[] = [];
			input.addEventListener("click", (event) => clicks.push(event));
			const restore = pointAt(input);
			try {
				const touchEnd = await tap(input);
				expect(touchEnd.defaultPrevented).toBe(true);
				expect(focus).toHaveBeenCalledWith({ preventScroll: true });
				// The prevented touchend sends no click: the provider sends one.
				expect(clicks).toHaveLength(1);
				expect(clicks[0]!.clientX).toBe(12);
				expect(clicks[0]!.clientY).toBe(34);
				expect(clicks[0]!.detail).toBe(1);
				expect(input.style.opacity).toBe("0.5");
				expect(input.style.transform).toBe("scale(1)");
				expect(input.style.transition).toBe("opacity 1s");
				await vi.waitFor(() =>
					expect(page.getByTestId("backdrop").element()).not.toHaveAttribute("data-swiping"),
				);
			} finally {
				restore();
				focus.mockRestore();
			}
		});

		it("focuses a contentEditable element on touchend", async () => {
			await render(DrawerKeyboardCase, { content: "editable" });
			const editable = page.getByTestId("input").element();
			const restore = pointAt(page.getByTestId("inner").element());
			try {
				const touchEnd = await tap(page.getByTestId("inner").element() as HTMLElement);
				expect(touchEnd.defaultPrevented).toBe(true);
				expect(editable).toHaveFocus();
			} finally {
				restore();
			}
		});

		it.each([
			["picker inputs", { inputType: "date" }],
			["disabled inputs", { disabled: true }],
		])("preserves native taps on %s", async (_name, props) => {
			await render(DrawerKeyboardCase, { content: "input", ...props });
			const input = page.getByTestId("input").element() as HTMLElement;
			const focus = vi.spyOn(input, "focus");
			const restore = pointAt(input);
			try {
				const touchEnd = await tap(input);
				expect(touchEnd.defaultPrevented).toBe(false);
				expect(focus).not.toHaveBeenCalled();
			} finally {
				restore();
				focus.mockRestore();
			}
		});

		it("does not focus a keyboard input on touchend without touchstart", async () => {
			await render(DrawerKeyboardCase, { content: "input" });
			const input = page.getByTestId("input").element() as HTMLElement;
			const restore = pointAt(input);
			try {
				const touchEnd = await tap(input, { start: false });
				expect(touchEnd.defaultPrevented).toBe(false);
				expect(input).not.toHaveFocus();
			} finally {
				restore();
			}
		});

		it("does not focus a keyboard input after touchcancel", async () => {
			await render(DrawerKeyboardCase, { content: "input" });
			const input = page.getByTestId("input").element() as HTMLElement;
			const restore = pointAt(input);
			try {
				fireTouch("touchstart", input, {
					touches: [createTouch(input, { clientX: 12, clientY: 34 })],
				});
				fireTouch("touchcancel", input, {
					touches: [],
					changedTouches: [createTouch(input, { clientX: 12, clientY: 34 })],
				});
				const touchEnd = await tap(input, { start: false });
				expect(touchEnd.defaultPrevented).toBe(false);
			} finally {
				restore();
			}
		});

		it("does not focus a keyboard input while a nested drawer is open", async () => {
			await render(DrawerKeyboardCase, { content: "nested" });
			const input = page.getByTestId("input").element() as HTMLElement;
			const restore = pointAt(input);
			try {
				const touchEnd = await tap(input);
				expect(touchEnd.defaultPrevented).toBe(false);
			} finally {
				restore();
			}
		});

		it("preserves native taps on an already-focused keyboard input", async () => {
			// No visual viewport: an already-focused input keeps its native tap.
			const original = Object.getOwnPropertyDescriptor(window, "visualViewport");
			Object.defineProperty(window, "visualViewport", { configurable: true, value: undefined });
			try {
				await render(DrawerKeyboardCase, { content: "input" });
				const input = page.getByTestId("input").element() as HTMLElement;
				input.focus();
				const restore = pointAt(input);
				try {
					const touchEnd = await tap(input);
					expect(touchEnd.defaultPrevented).toBe(false);
				} finally {
					restore();
				}
			} finally {
				if (original) {
					Object.defineProperty(window, "visualViewport", original);
				}
			}
		});
	});

	describe("alignment on Android", () => {
		/** An 800px layout and visual viewport, and Android as `android` says; restored after. */
		function setupAndroid(android: boolean) {
			const spy = vi.spyOn(userAgent.os, "android", "get").mockReturnValue(android);
			const restoreInnerHeight = mockWindowInnerHeight(800);
			const visualViewport = mockVisualViewport(800);
			onTestFinished(() => {
				visualViewport.restore();
				restoreInnerHeight();
				spy.mockRestore();
			});
			return visualViewport;
		}

		/** A 420px Drawer.Content from 300 to 720 with a field `inputTop` px down its content. */
		async function renderAlignmentDrawer(inputTop: number, textareaHeight?: number) {
			const field =
				textareaHeight === undefined
					? `<input data-testid="input" type="text" />`
					: `<textarea data-testid="input"></textarea>`;
			await render(DrawerKeyboardCase, {
				content: "content-body",
				contentStyle: "height: 420px; overflow-y: auto",
				body: html(
					`<div style="display: contents"><div style="height: 900px"></div>${field}</div>`,
				),
			});
			const scroll = page.getByTestId("scroll").element() as HTMLElement;
			const input = page.getByTestId("input").element() as HTMLElement;
			const height = textareaHeight ?? 40;
			defineScrollSize(scroll, 420, 1200);
			scroll.getBoundingClientRect = () => rectFrom(300, 720);
			input.getBoundingClientRect = () =>
				rectFrom(inputTop - scroll.scrollTop, inputTop + height - scroll.scrollTop);
			return { scroll, input };
		}

		/** Each alignment scroll's options so far; the scrolls apply at once. */
		function recordScrolls(scroll: HTMLElement) {
			instantScrollTo(scroll);
			const scrollTo = vi.spyOn(scroll, "scrollTo");
			return () => scrollTo.mock.calls.map(([options]) => options);
		}

		// The visible band above a 500px keyboard: from 300 to 500.
		it.each([
			{ name: "leaves a visible field in place on Android", android: true, expected: [] },
			{ name: "centers a visible field elsewhere", android: false, expected: [50] },
			{
				name: "reveals a covered field by the minimum distance on Android",
				android: true,
				inputTop: 650,
				expected: [206],
			},
			{ name: "centers a covered field elsewhere", android: false, inputTop: 650, expected: [270] },
			{
				name: "leaves a tall textarea that fits the visible band in place on Android",
				android: true,
				inputTop: 320,
				textareaHeight: 175,
				expected: [],
			},
			{
				name: "reveals a covered tall textarea without hiding its bottom on Android",
				android: true,
				inputTop: 350,
				textareaHeight: 190,
				expected: [45],
			},
			{
				name: "aligns the top of a textarea taller than the visible band on Android",
				android: true,
				inputTop: 350,
				textareaHeight: 300,
				expected: [50],
			},
		])("$name", async ({ android, inputTop = 430, textareaHeight, expected }) => {
			const visualViewport = setupAndroid(android);
			const { scroll, input } = await renderAlignmentDrawer(inputTop, textareaHeight);
			const scrolls = recordScrolls(scroll);

			input.focus({ preventScroll: true });
			visualViewport.resize(500);
			await flushAnimationFrames(10);

			expect(scrolls()).toEqual(expected.map((top) => expect.objectContaining({ top })));
		});

		it("re-issues a canceled alignment scroll within a few frames", async () => {
			const visualViewport = setupAndroid(true);
			vi.useFakeTimers();
			onTestFinished(() => {
				vi.useRealTimers();
			});
			const { scroll, input } = await renderAlignmentDrawer(650);
			// It never moves: a smooth scroll canceled by Chrome's own reveal of the focused field.
			const scrollToSpy = vi.spyOn(scroll, "scrollTo").mockImplementation(() => {});

			input.focus({ preventScroll: true });
			visualViewport.resize(500);
			vi.advanceTimersToNextFrame();
			vi.advanceTimersToNextFrame();
			expect(scrollToSpy).toHaveBeenCalledTimes(1);

			for (let index = 0; index < 4; index += 1) {
				vi.advanceTimersToNextFrame();
			}
			expect(scrollToSpy).toHaveBeenCalledTimes(2);
			expect(scrollToSpy).toHaveBeenLastCalledWith(expect.objectContaining({ top: 206 }));
		});
	});
});
