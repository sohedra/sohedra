// Drawer.VirtualKeyboardProvider with a drawer in a shadow root: its focus and scroll handling
// across the shadow boundary.

import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { createTouch, createTouchEvent, fireTouch } from "../../kit/kit-swipe.js";
import DrawerKeyboardCase from "./fixtures/drawer-keyboard-case.svelte";
import DrawerShadowCase from "./fixtures/drawer-shadow-case.svelte";

describe("Drawer in a shadow root", () => {
	let host: HTMLElement | null = null;

	function createShadowRoot() {
		host = document.body.appendChild(document.createElement("div"));
		return host.attachShadow({ mode: "open" });
	}

	afterEach(() => {
		host?.remove();
		host = null;
	});

	it("uses shadow-root hit testing for touch swipe targets", async () => {
		const shadowRoot = createShadowRoot();
		const originalDocument = document.elementFromPoint;
		const originalShadow = shadowRoot.elementFromPoint;
		try {
			await render(DrawerShadowCase, { container: shadowRoot, variant: "targets" });
			const target = shadowRoot.querySelector<HTMLElement>('[data-testid="target"]')!;
			const ignored = shadowRoot.querySelector<HTMLElement>('[data-testid="ignored"]')!;
			const backdrop = shadowRoot.querySelector<HTMLElement>('[data-testid="backdrop"]')!;
			// An in-popup element from the document hit test would start the swipe if the shadow
			// root weren't consulted.
			document.elementFromPoint = () => target;
			shadowRoot.elementFromPoint = () => ignored;
			fireTouch("touchstart", ignored, {
				touches: [createTouch(ignored, { clientX: 0, clientY: 0 })],
			});
			expect(backdrop).not.toHaveAttribute("data-swiping");
			fireTouch("touchend", ignored, {
				touches: [],
				changedTouches: [createTouch(ignored, { clientX: 0, clientY: 0 })],
			});

			shadowRoot.elementFromPoint = () => target;
			fireTouch("touchstart", target, {
				touches: [createTouch(target, { clientX: 0, clientY: 0 })],
			});
			expect(backdrop).toHaveAttribute("data-swiping", "");
		} finally {
			document.elementFromPoint = originalDocument;
			shadowRoot.elementFromPoint = originalShadow;
		}
	});

	it("starts a swipe inside a shadow root using real hit testing", async () => {
		const shadowRoot = createShadowRoot();
		await render(DrawerShadowCase, { container: shadowRoot, variant: "real" });
		const popup = shadowRoot.querySelector<HTMLElement>('[data-testid="popup"]')!;
		const backdrop = shadowRoot.querySelector<HTMLElement>('[data-testid="backdrop"]')!;
		fireTouch("touchstart", popup, {
			touches: [createTouch(popup, { clientX: 100, clientY: 100 })],
		});
		fireTouch("touchmove", popup, {
			touches: [createTouch(popup, { clientX: 100, clientY: 125 })],
		});
		await vi.waitFor(() => expect(backdrop).toHaveAttribute("data-swiping", ""));
		fireTouch("touchend", popup, {
			touches: [],
			changedTouches: [createTouch(popup, { clientX: 100, clientY: 125 })],
		});
	});

	describe("falls back to the touch target when point lookup misses", () => {
		function tapWithoutHitTest(input: HTMLElement, root: Document | ShadowRoot) {
			const original = root.elementFromPoint;
			root.elementFromPoint = () => null;
			try {
				fireTouch("touchstart", input, {
					touches: [createTouch(input, { clientX: 0, clientY: 0 })],
				});
				const touchEnd = createTouchEvent("touchend", {
					touches: [],
					changedTouches: [createTouch(input, { clientX: 0, clientY: 0 })],
				});
				input.dispatchEvent(touchEnd);
				return touchEnd;
			} finally {
				root.elementFromPoint = original;
			}
		}

		it("in the document", async () => {
			await render(DrawerKeyboardCase, { content: "input", initialFocus: false });
			const input = page.getByTestId("input").element() as HTMLElement;
			const touchEnd = tapWithoutHitTest(input, document);
			expect(touchEnd.defaultPrevented).toBe(true);
			expect(input).toHaveFocus();
		});

		it("in a shadow root", async () => {
			const shadowRoot = createShadowRoot();
			await render(DrawerShadowCase, { container: shadowRoot, variant: "keyboard" });
			const input = shadowRoot.querySelector<HTMLElement>('[data-testid="input"]')!;
			const touchEnd = tapWithoutHitTest(input, shadowRoot);
			expect(touchEnd.defaultPrevented).toBe(true);
			expect(shadowRoot.activeElement).toBe(input);
		});
	});
});
