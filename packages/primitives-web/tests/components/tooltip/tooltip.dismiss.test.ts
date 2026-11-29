// How Tooltip closes beside a popup opened after it: an Escape that reaches the page closes only
// the popup opened last, and a press inside that popup is its own.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import TooltipLayers from "./fixtures/tooltip-layers.svelte";

describe("Tooltip dismissal", () => {
	describe("beside a popover opened after it", () => {
		it("leaves the tooltip open when an Escape on the page closes the popover", async () => {
			const screen = await render(TooltipLayers);
			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
			await screen.rerender({ popoverOpen: true });
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();
			if (document.activeElement instanceof HTMLElement) {
				document.activeElement.blur();
			}

			await userEvent.keyboard("{Escape}");

			await expect.element(page.getByTestId("popover")).not.toBeInTheDocument();
			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
		});

		it("stays open on a press inside the popover", async () => {
			const screen = await render(TooltipLayers);
			await screen.rerender({ popoverOpen: true });
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();

			await userEvent.click(page.getByRole("button", { name: "Inside" }));

			await expect.element(page.getByTestId("tooltip")).toBeInTheDocument();
			await expect.element(page.getByTestId("popover")).toBeInTheDocument();
		});
	});
});
