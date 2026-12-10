// A portal that only moves its element (Tooltip, PreviewCard) leaves its content's tab order
// alone: focus that leaves the content can come back to it. Fields, which WebKit's Tab reaches.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import PortalMoveCard from "./fixtures/portal-move-card.svelte";

describe("a portal that only moves its element", () => {
	it("keeps the content tabbable after focus leaves it and comes back with Shift+Tab", async () => {
		await render(PortalMoveCard);
		const inside = page.getByTestId("inside");
		((await inside.findElement()) as HTMLElement).focus();
		await expect.element(inside).toHaveFocus();

		// Leave the portal's content for the page, then come back.
		await userEvent.keyboard("{Tab}");
		await expect.element(page.getByRole("textbox", { name: "After" })).toHaveFocus();
		await expect.element(inside).not.toHaveAttribute("tabindex", "-1");

		await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
		await expect.element(inside).toHaveFocus();
		await expect.element(inside).not.toHaveAttribute("tabindex", "-1");
	});
});
