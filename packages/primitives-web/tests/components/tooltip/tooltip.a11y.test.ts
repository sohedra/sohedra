// Tooltip on a page has no axe violations, closed and open by each opening, and exposes the
// accessibility tree each state shows.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import TooltipPage from "./fixtures/tooltip-page.svelte";

const body = () => page.elementLocator(document.body);

describe("Tooltip accessibility", () => {
	it("has no violations closed", async () => {
		await render(TooltipPage);
		await expect.element(page.getByRole("button", { name: "Bold" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open", async () => {
		await render(TooltipPage, { open: true });
		await expect.element(page.getByText("Make the selection bold")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations opened by hover", async () => {
		await render(TooltipPage);
		await userEvent.hover(page.getByRole("button", { name: "Bold" }));
		await expect.element(page.getByText("Make the selection bold")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations opened by keyboard focus", async () => {
		await render(TooltipPage);
		// A key press first, so the focus counts as keyboard focus (WebKit's Tab skips buttons).
		await userEvent.keyboard("{Shift}");
		(page.getByRole("button", { name: "Bold" }).element() as HTMLElement).focus();
		await expect.element(page.getByText("Make the selection bold")).toBeVisible();
		await expectNoAxeViolations();
	});

	describe("accessibility tree", () => {
		it("shows the trigger alone while closed", async () => {
			await render(TooltipPage);
			await expect.element(page.getByRole("button", { name: "Bold" })).toBeVisible();
			await expect.element(body()).toMatchAriaInlineSnapshot(`
				- main:
				  - heading "Editor" [level=1]
				  - button "Bold"
			`);
		});

		it("shows the tooltip's text beside the trigger while open", async () => {
			await render(TooltipPage, { open: true });
			await expect.element(page.getByText("Make the selection bold")).toBeVisible();
			await expect.element(body()).toMatchAriaInlineSnapshot(`
				- main:
				  - heading "Editor" [level=1]
				  - button "Bold"
				- text: Make the selection bold
			`);
		});
	});
});
