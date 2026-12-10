// Popover.Root's page scroll lock when a touch opens a modal popover, unmounted or kept mounted
// while closed: on for a popup that spans the viewport's width, off for a narrower one.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch, touchPress } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";

const trigger = () => page.getByRole("button", { name: "Toggle" });

function isScrollLocked(doc: Document = document) {
	return (
		doc.documentElement.style.overflow === "hidden" ||
		doc.documentElement.hasAttribute("data-sohedra-scroll-locked") ||
		doc.body.style.overflow === "hidden"
	);
}

/** A finger's tap on the trigger, as a page sees it; no real input taps with a touch pointer. */
function tapTrigger() {
	touchPress(trigger());
	dispatch(trigger(), "click", { detail: 1 });
}

describe("Popover.Root opened by touch", () => {
	describe.each([
		{ name: "unmounted while closed", keepMounted: false },
		{ name: "kept mounted while closed", keepMounted: true },
	])("with a modal popup $name", ({ keepMounted }) => {
		it("locks the page's scroll when the popup spans the viewport's width", async () => {
			await render(PopoverDemo, {
				rootProps: { modal: true },
				portalProps: { keepMounted },
				positionerProps: { style: "width: calc(100vw - 10px)" },
			});

			tapTrigger();

			await expect.element(page.getByRole("dialog")).toBeVisible();
			await expect.poll(() => isScrollLocked()).toBe(true);
		});

		it("leaves the page's scroll alone when the popup is narrower than the viewport", async () => {
			await render(PopoverDemo, {
				rootProps: { modal: true },
				portalProps: { keepMounted },
				positionerProps: { style: "width: 240px" },
			});
			// The previous case's lock lifts a tick after its popover unmounts.
			await expect.poll(() => isScrollLocked()).toBe(false);

			tapTrigger();
			await expect.element(page.getByRole("dialog")).toBeVisible();
			await nextFrame();

			expect(isScrollLocked()).toBe(false);
		});
	});
});
