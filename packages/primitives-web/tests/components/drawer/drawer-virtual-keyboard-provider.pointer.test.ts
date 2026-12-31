// Drawer.VirtualKeyboardProvider and taps: lift points, labels and their redirection, the hit-slop
// probe, the tap threshold, and the refocus that brings back a natively dismissed keyboard.

import { createRawSnippet } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { userAgent } from "#lib/foundation/kernel/index.js";

import { settle } from "../../kit/kit-frames.js";
import { createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import { mockVisualViewport, mockWindowInnerHeight } from "../../kit/kit-viewport.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";

const html = (markup: string) => createRawSnippet(() => ({ render: () => markup.trim() }));

function keyboardViewport(height = 800) {
	const restoreInnerHeight = mockWindowInnerHeight(800);
	const visualViewport = mockVisualViewport(height);
	onTestFinished(() => {
		visualViewport.restore();
		restoreInnerHeight();
	});
	return visualViewport;
}

function pointAt(
	resolve: (x: number, y: number) => Element | null,
	root: DocumentOrShadowRoot = document,
) {
	const original = root.elementFromPoint;
	root.elementFromPoint = resolve;
	onTestFinished(() => {
		root.elementFromPoint = original;
	});
}

const touchAt = (target: Element, clientX: number, clientY: number) => ({
	touches: [createTouch(target, { clientX, clientY })],
});

/** A `touchend` lifting a finger at a point. */
const touchEndAt = (target: Element, clientX: number, clientY: number) =>
	createTouchEvent("touchend", {
		touches: [],
		changedTouches: [createTouch(target, { clientX, clientY })],
	});

/** A touchstart on `target`, then a touchend at `end` dispatched on `liftTarget`. */
async function tap(
	target: Element,
	start: [number, number],
	end: [number, number] = start,
	liftTarget: Element = target,
) {
	fireTouch("touchstart", target, touchAt(target, start[0], start[1]));
	const touchEnd = touchEndAt(liftTarget, end[0], end[1]);
	liftTarget.dispatchEvent(touchEnd);
	await settle();
	return touchEnd;
}

function clicksOn(element: Element) {
	const clicks: MouseEvent[] = [];
	element.addEventListener("click", (event) => clicks.push(event as MouseEvent));
	return clicks;
}

const INPUT_AND_BUTTON = html(`
	<div style="display: contents">
		<input data-testid="input" type="text" />
		<button data-testid="button" type="button">Action</button>
	</div>
`);

describe("Drawer.VirtualKeyboardProvider", () => {
	it("preserves native taps that lift over a neighboring interactive element", async () => {
		await render(DrawerKeyboardCase, { content: "body", body: INPUT_AND_BUTTON });

		const input = page.getByTestId("input").element();
		const button = page.getByTestId("button").element();
		const focusSpy = vi.spyOn(input, "focus");
		const inputClicks = clicksOn(input);
		// The finger lifts over the button, but `touchend.target` stays on the touchstart input.
		pointAt(() => button);

		const touchEnd = await tap(input, [0, 0], [5, 5]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(inputClicks).toHaveLength(0);
	});

	it("resolves the lift point through the shadow root when the drawer renders in one", async () => {
		const host = document.body.appendChild(document.createElement("div"));
		const shadowRoot = host.attachShadow({ mode: "open" });
		onTestFinished(() => host.remove());

		await render(DrawerKeyboardCase, {
			content: "body",
			container: shadowRoot,
			body: INPUT_AND_BUTTON,
		});

		const input = shadowRoot.querySelector<HTMLInputElement>('[data-testid="input"]');
		const button = shadowRoot.querySelector<HTMLButtonElement>('[data-testid="button"]');
		expect(input).not.toBeNull();
		expect(button).not.toBeNull();

		const focusSpy = vi.spyOn(input!, "focus");
		// A document hit test retargets shadow content to the host: only the shadow root sees the
		// button under the lift point.
		pointAt(() => host);
		pointAt(() => button, shadowRoot);

		const touchEnd = await tap(input!, [0, 0], [5, 5]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it("preserves native taps on disabled textareas", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`<textarea data-testid="input" disabled></textarea>`),
		});

		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		const clicks = clicksOn(input);
		pointAt(() => input);

		const touchEnd = await tap(input, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(clicks).toHaveLength(0);
	});

	it("preserves native taps on a disabled labelled control", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<label data-testid="label" for="note">Note</label>
					<input data-testid="input" id="note" type="text" disabled />
				</div>
			`),
		});

		const label = page.getByTestId("label").element();
		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		const labelClicks = clicksOn(label);
		pointAt(() => label);

		const touchEnd = await tap(label, [24, 48]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
		expect(labelClicks).toHaveLength(0);
	});

	it("focuses a keyboard input with data-sohedra-swipe-ignore without starting drawer swipe", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`<input data-testid="input" data-sohedra-swipe-ignore type="text" />`),
		});

		const backdrop = page.getByTestId("backdrop").element();
		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		pointAt(() => input);

		fireTouch("touchstart", input, touchAt(input, 0, 0));
		await settle();

		expect(backdrop).not.toHaveAttribute("data-swiping");

		const touchEnd = touchEndAt(input, 0, 0);
		input.dispatchEvent(touchEnd);
		await settle();

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
		expect(backdrop).not.toHaveAttribute("data-swiping");
	});

	it("refocuses an already-focused keyboard input when the keyboard viewport is closed", async () => {
		keyboardViewport(800);
		await render(DrawerKeyboardCase, { content: "input" });

		const input = page.getByTestId("input").element();
		input.focus();
		await settle();

		const focusSpy = vi.spyOn(input, "focus");
		const blurSpy = vi.spyOn(input, "blur");
		pointAt(() => input);

		const touchEnd = await tap(input, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(blurSpy).toHaveBeenCalledTimes(1);
		// iOS 27 shows a keyboard it dismissed natively again only for a refocus of the focused
		// input, so the blur and focus are followed by one.
		expect(focusSpy).toHaveBeenCalledTimes(2);
		expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
		expect(input).toHaveFocus();
	});

	it("refocuses a tapped input after focus moves from another input while the keyboard is closed", async () => {
		keyboardViewport(800);
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<input data-testid="first" type="text" />
					<input data-testid="second" type="text" />
				</div>
			`),
		});

		const first = page.getByTestId("first").element();
		const second = page.getByTestId("second").element();
		// The keyboard was dismissed natively, leaving the first field focused.
		first.focus();
		await settle();
		const focusedDuringCall: boolean[] = [];
		const focus = second.focus.bind(second);
		const focusSpy = vi.spyOn(second, "focus").mockImplementation((options) => {
			focusedDuringCall.push(document.activeElement === second);
			focus(options);
		});
		const onFocus = vi.fn();
		second.addEventListener("focus", onFocus);
		pointAt(() => second);

		const touchEnd = await tap(second, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusedDuringCall).toEqual([false, true]);
		expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
		expect(onFocus).toHaveBeenCalledTimes(1);
		expect(second).toHaveFocus();
	});

	it("preserves native taps on a focused input on Android when no keyboard is detected", async () => {
		// A keyboard that resizes the layout viewport shrinks `innerHeight` with the visual
		// viewport, so it is never detected; Android shows a dismissed keyboard on a native tap.
		const android = vi.spyOn(userAgent.os, "android", "get").mockReturnValue(true);
		onTestFinished(() => android.mockRestore());
		const restoreInnerHeight = mockWindowInnerHeight(500);
		const visualViewport = mockVisualViewport(500);
		onTestFinished(() => {
			visualViewport.restore();
			restoreInnerHeight();
		});
		await render(DrawerKeyboardCase, { content: "input" });

		const input = page.getByTestId("input").element();
		input.focus();
		await settle();
		const focusSpy = vi.spyOn(input, "focus");
		const blurSpy = vi.spyOn(input, "blur");
		pointAt(() => input);

		const touchEnd = await tap(input, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(blurSpy).not.toHaveBeenCalled();
		expect(focusSpy).not.toHaveBeenCalled();
		expect(input).toHaveFocus();
	});

	it.each(["explicit", "implicit"])(
		"preserves preventScroll after activating an %s label with no input focused",
		async (association) => {
			const field = `<input data-testid="input" id="note" type="text" />`;
			await render(DrawerKeyboardCase, {
				content: "body",
				initialFocus: false,
				body: html(
					association === "explicit"
						? `<div style="display: contents">
								<label data-testid="label" for="note"><span data-testid="label-text">Note</span></label>
								${field}
							</div>`
						: `<label data-testid="label"><span data-testid="label-text">Note</span>${field}</label>`,
				),
			});

			const label = page.getByTestId("label").element();
			const input = page.getByTestId("input").element();
			const labelText = page.getByTestId("label-text").element();
			expect(input).not.toHaveFocus();
			const focusSpy = vi.spyOn(input, "focus");
			const onFocus = vi.fn();
			const onBlur = vi.fn();
			input.addEventListener("focus", onFocus);
			input.addEventListener("blur", onBlur);
			const inputClicks: MouseEvent[] = [];
			let focusCallsDuringActivation = 0;
			input.addEventListener("click", (event) => {
				inputClicks.push(event as MouseEvent);
				focusCallsDuringActivation = focusSpy.mock.calls.length;
			});
			const labelClicks: MouseEvent[] = [];
			label.addEventListener("click", (event) => {
				if (event.target === labelText) {
					labelClicks.push(event as MouseEvent);
				}
			});
			pointAt(() => labelText);

			const touchEnd = await tap(labelText, [24, 48]);

			expect(touchEnd.defaultPrevented).toBe(true);
			expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
			expect(labelClicks).toHaveLength(1);
			expect(labelClicks[0]!.clientX).toBe(24);
			expect(labelClicks[0]!.clientY).toBe(48);
			expect(labelClicks[0]!.detail).toBe(1);
			expect(labelClicks[0]!.defaultPrevented).toBe(false);
			expect(inputClicks).toHaveLength(1);
			// WebKit's label default action refocuses without preventScroll after forwarding the
			// click: reapplied after activation without a new focus/blur cycle.
			expect(focusCallsDuringActivation).toBe(1);
			expect(focusSpy).toHaveBeenCalledTimes(2);
			expect(focusSpy).toHaveBeenLastCalledWith({ preventScroll: true });
			expect(onFocus).toHaveBeenCalledTimes(1);
			expect(onBlur).not.toHaveBeenCalled();
			expect(input).toHaveFocus();
		},
	);

	it("preserves a focus change from a label click handler", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			initialFocus: false,
			body: html(`
				<div style="display: contents">
					<label data-testid="label" for="note">Note</label>
					<input data-testid="input" id="note" />
					<button data-testid="other" type="button">Other</button>
				</div>
			`),
		});

		const label = page.getByTestId("label").element();
		const input = page.getByTestId("input").element();
		const other = page.getByTestId("other").element();
		label.addEventListener("click", (event) => {
			event.preventDefault();
			other.focus();
		});
		const focusSpy = vi.spyOn(input, "focus");
		pointAt(() => label);

		await tap(label, [24, 48]);

		expect(other).toHaveFocus();
		expect(focusSpy).toHaveBeenCalledTimes(1);
	});

	it("probes nearby points to resolve a keyboard input retargeted on touchend", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div data-testid="wrapper" style="padding: 20px">
					<input data-testid="input" type="text" />
				</div>
			`),
		});

		const wrapper = page.getByTestId("wrapper").element();
		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		// Only a point 16px below the tap resolves to the input: the hit-slop probe finds it.
		pointAt((_x, y) => (y === 16 ? input : wrapper));

		const touchEnd = await tap(wrapper, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
	});

	it("does not focus a keyboard input when the touch moves past the tap threshold", async () => {
		await render(DrawerKeyboardCase, { content: "input" });

		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		pointAt(() => input);

		fireTouch("touchstart", input, touchAt(input, 0, 0));
		// Past the 10px tap threshold the gesture is a scroll, not a tap.
		fireTouch("touchmove", input, touchAt(input, 0, 80));
		const touchEnd = touchEndAt(input, 0, 80);
		input.dispatchEvent(touchEnd);
		await settle();

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();

		fireTouch("touchstart", input, touchAt(input, 0, 0));
		fireTouch("touchmove", input, touchAt(input, 0, 5));
		const shortMoveTouchEnd = touchEndAt(input, 0, 5);
		input.dispatchEvent(shortMoveTouchEnd);
		await settle();

		expect(shortMoveTouchEnd.defaultPrevented).toBe(true);
		expect(input).toHaveFocus();
	});

	it("does not steal a tap that lands on an interactive element near a keyboard input", async () => {
		await render(DrawerKeyboardCase, {
			content: "body",
			body: html(`
				<div style="display: contents">
					<input data-testid="input" type="text" />
					<button data-testid="clear" type="button">Clear</button>
				</div>
			`),
		});

		const input = page.getByTestId("input").element();
		const clear = page.getByTestId("clear").element();
		const focusSpy = vi.spyOn(input, "focus");
		// The tap lands on the button; only the hit-slop probe points resolve to the input.
		pointAt((x, y) => (x === 0 && y === 0 ? clear : input));

		const touchEnd = await tap(clear, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it("preserves native taps on keyboard inputs while pinch-zoomed", async () => {
		const visualViewport = keyboardViewport(800);
		await render(DrawerKeyboardCase, { content: "input" });

		const input = page.getByTestId("input").element();
		const focusSpy = vi.spyOn(input, "focus");
		pointAt(() => input);

		visualViewport.setScale(1.5);
		await settle();

		const touchEnd = await tap(input, [0, 0]);

		expect(touchEnd.defaultPrevented).toBe(false);
		expect(focusSpy).not.toHaveBeenCalled();
	});

	it("ignores a directly captured touch target while a closed drawer remains mounted", async () => {
		await render(DrawerKeyboardCase, {
			content: "direct",
			initialFocus: false,
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});

		const input = page.getByTestId("input").element();
		pointAt(() => input);

		(page.getByRole("button", { name: "Close", exact: true }).element() as HTMLElement).click();
		await settle();
		await vi.waitFor(() =>
			expect(page.getByTestId("popup").element()).toHaveAttribute("data-closed", ""),
		);

		fireTouch("touchstart", input, touchAt(input, 0, 0));
		fireTouch("touchmove", input, { touches: [] });
		input.dispatchEvent(touchEndAt(input, 0, 0));

		expect(input).not.toHaveFocus();
	});

	it("uses the remaining touch and MouseEvent fallback for keyboard taps", async () => {
		await render(DrawerKeyboardCase, { content: "input", initialFocus: false });

		const input = page.getByTestId("input").element();
		const pointerEventDescriptor = Object.getOwnPropertyDescriptor(window, "PointerEvent");
		pointAt(() => null);
		Object.defineProperty(window, "PointerEvent", { configurable: true, value: undefined });
		onTestFinished(() => {
			if (pointerEventDescriptor) {
				Object.defineProperty(window, "PointerEvent", pointerEventDescriptor);
			}
		});

		fireTouch("touchstart", input, touchAt(input, 10, 20));
		const touchEnd = createTouchEvent("touchend", {
			changedTouches: [],
			touches: [createTouch(input, { clientX: 10, clientY: 20 })],
		});
		input.dispatchEvent(touchEnd);

		expect(touchEnd.defaultPrevented).toBe(true);
		expect(input).toHaveFocus();
	});

	it("ignores a keyboard tap whose native target is not an element", async () => {
		await render(DrawerKeyboardCase, { content: "input", initialFocus: false });

		const input = page.getByTestId("input").element();
		const viewport = page.getByTestId("viewport").element();
		pointAt(() => null);

		fireTouch("touchstart", input, touchAt(input, 10, 20));
		const touchEnd = touchEndAt(input, 10, 20);
		const composedPath = touchEnd.composedPath.bind(touchEnd);
		let windowPaths = 0;
		touchEnd.composedPath = () => {
			if (touchEnd.currentTarget !== viewport) {
				return composedPath();
			}
			windowPaths += 1;
			return [window];
		};
		input.dispatchEvent(touchEnd);

		// The adaptation took effect: the Viewport's handler saw no element target.
		expect(windowPaths).toBeGreaterThan(0);
		expect(touchEnd.defaultPrevented).toBe(false);
		expect(input).not.toHaveFocus();
	});

	it("ignores touchend without a lift coordinate", async () => {
		await render(DrawerKeyboardCase, { content: "input", initialFocus: false });

		const input = page.getByTestId("input").element();
		fireTouch("touchstart", input, touchAt(input, 10, 20));
		input.dispatchEvent(createTouchEvent("touchend", { changedTouches: [], touches: [] }));
		await settle();

		expect(input).not.toHaveFocus();
	});
});
