// Tooltip.Portal: a closed popup it keeps mounted, hidden, or unmounts, and the measured variables
// a kept-mounted Positioner keeps while closed.
import { isInaccessible } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { away } from "../../kit/kit-hover.js";
import TooltipDemo from "./fixtures/tooltip-demo.svelte";

describe("Tooltip.Portal", () => {
	describe("prop: keepMounted", () => {
		it("renders the closed popup as hidden instead of unmounting it", async () => {
			await render(TooltipDemo, { portalProps: { keepMounted: true } });
			await expect.element(page.getByTestId("popup")).toBeInTheDocument();
			expect(isInaccessible(page.getByTestId("popup").element())).toBe(true);
		});

		it("unmounts the closed popup by default", async () => {
			await render(TooltipDemo);
			await expect.element(page.getByTestId("trigger")).toBeInTheDocument();
			expect(page.getByTestId("popup").query()).toBe(null);
		});

		it("keeps the Positioner's measured variables while closed", async () => {
			await render(TooltipDemo, { portalProps: { keepMounted: true }, triggerProps: { delay: 0 } });

			await userEvent.hover(page.getByTestId("trigger"));
			const positioner = page.getByTestId("positioner").element() as HTMLElement;
			await expect.poll(() => positioner.style.getPropertyValue("--anchor-width")).not.toBe("");
			const anchorWidth = positioner.style.getPropertyValue("--anchor-width");
			const availableHeight = positioner.style.getPropertyValue("--available-height");

			await away();

			await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-closed");
			expect(positioner.style.getPropertyValue("--anchor-width")).toBe(anchorWidth);
			expect(positioner.style.getPropertyValue("--available-height")).toBe(availableHeight);
			expect(positioner.style.getPropertyValue("--transform-origin")).not.toBe("");
		});
	});
});
