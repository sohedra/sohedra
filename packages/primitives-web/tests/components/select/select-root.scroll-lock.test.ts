// Select.Root's page scroll lock when a touch opens it: on for a modal popup that spans the
// viewport's width, off for a narrower one, and off still after a quick reopen during the close.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { touchPress } from "../../kit/kit-events.js";
import { holdFrames, nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const ONE = [{ value: "1", label: "1" }];
const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");

function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === "hidden" ||
		doc.documentElement.hasAttribute("data-sohedra-scroll-locked") ||
		doc.body.style.overflow === "hidden"
	);
}

describe("Select.Root", () => {
	describe("opened by touch", () => {
		it("locks the page's scroll when a modal popup spans the viewport's width", async () => {
			await render(SelectDemo, {
				rootProps: { modal: true },
				positionerProps: { style: "width: calc(100vw - 10px)" },
				items: ONE,
			});

			// No real input presses with a touch pointer: the touch press is dispatched.
			touchPress(trigger());

			await expect.element(listbox()).toBeVisible();
			await expect.poll(() => isScrollLocked(trigger().element().ownerDocument)).toBe(true);
		});

		it("leaves the page's scroll alone when a modal popup is narrower than the viewport", async () => {
			await render(SelectDemo, {
				rootProps: { modal: true },
				positionerProps: { style: "width: 240px" },
				items: ONE,
			});

			// No real input presses with a touch pointer: the touch press is dispatched.
			touchPress(trigger());
			await expect.element(listbox()).toBeVisible();
			await nextFrame();

			expect(isScrollLocked(trigger().element().ownerDocument)).toBe(false);
		});

		it("leaves the page's scroll alone after a touch reopens it while it closes", async ({
			onTestFinished,
		}) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
			onTestFinished(() => {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
			});
			injectStyle(`
				@keyframes select-close-test { to { opacity: 0; } }
				.animation-test-indicator[data-ending-style] { animation: select-close-test 20ms linear; }
			`);
			const frames = holdFrames();
			await render(SelectDemo, {
				rootProps: { modal: true },
				popupProps: { class: "animation-test-indicator" },
				items: ONE,
			});

			// No real input presses with a touch pointer: the touch presses are dispatched.
			touchPress(trigger());
			frames.runAll();
			await settle();
			await expect.poll(() => listbox().query()).not.toBe(null);

			touchPress(trigger());
			frames.runAll();
			await settle();
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

			// Reopen while the close animation is still pending.
			touchPress(trigger());
			frames.runAll();
			await settle();
			await expect.poll(() => listbox().query()).not.toBe(null);

			// Past the 20 ms the close animation would have taken.
			await expect.poll(() => page.getByTestId("popup").element().getAnimations().length).toBe(0);
			expect(isScrollLocked(trigger().element().ownerDocument)).toBe(false);
		});
	});
});
