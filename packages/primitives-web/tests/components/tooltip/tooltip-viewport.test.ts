// Tooltip.Viewport: the instant type it mirrors, and a Positioner placed from its far edge while it
// transitions. Its containers and morphing run in the viewport suite (tooltip.conformance.test.ts).
// A focus opens a tooltip only while it is `:focus-visible`, so each case presses a key first.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { injectStyle } from "../../kit/kit-style.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";

describe("Tooltip.Viewport", () => {
	it("anchors the positioner from the far edge while it transitions", async () => {
		injectStyle('[data-testid="positioner"] { transition: transform 100ms; }');
		await userEvent.keyboard("{Escape}");
		await render(TooltipDemo, {
			trigger: "Trigger",
			// Room on the left, so the popup doesn't flip.
			triggerProps: { delay: 0, closeDelay: 0, style: "position: fixed; top: 200px; left: 300px" },
			positionerProps: { side: "left" },
			viewportProps: {},
		});

		(page.getByRole("button", { name: "Trigger" }).element() as HTMLElement).focus();

		const positioner = page.getByTestId("positioner");
		await expect.element(positioner).toHaveAttribute("data-side", "left");

		// A transitioning popup on the left side is positioned from the right edge, so a size change
		// keeps its far edge in place.
		await expect.poll(() => (positioner.element() as HTMLElement).style.right).not.toBe("");
		expect((positioner.element() as HTMLElement).style.left).toBe("");
	});

	it("mirrors the instant animation type of the tooltip", async () => {
		await userEvent.keyboard("{Escape}");
		await render(TooltipDemo, {
			trigger: "Trigger",
			triggerProps: { delay: 0, closeDelay: 0 },
			viewportProps: { "data-testid": "viewport" },
		});

		(page.getByRole("button", { name: "Trigger" }).element() as HTMLElement).focus();

		await expect.element(page.getByTestId("viewport")).toHaveAttribute("data-instant", "focus");
	});
});
