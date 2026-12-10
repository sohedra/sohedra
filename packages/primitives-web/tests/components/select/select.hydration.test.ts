// Select's server HTML hydrated in the browser: without a mismatch, with the same accessibility
// tree, the label linked to the trigger once hydrated, and the popup opening from the trigger.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import SelectPage from "./fixtures/select-page.svelte";

const PAGE = new URL("./fixtures/select-page.svelte", import.meta.url);

/** The page's server HTML on the page, not hydrated. */
async function serverPage() {
	return serverHtmlOnPage(await renderOnServer(PAGE));
}

describe("Select hydration", () => {
	it("hydrates without a mismatch, and opens from the hydrated trigger", async () => {
		const container = await serverPage();
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox: banana
		`);

		hydrateOnPage(container, SelectPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- main:
			  - heading "Order" [level=1]
			  - text: Produce
			  - combobox "Produce": banana
		`);
		await userEvent.click(page.getByRole("combobox", { name: "Produce" }));
		await expect.element(page.getByRole("listbox")).toBeVisible();
	});

	it("links the trigger to its label once hydrated", async () => {
		const container = await serverPage();
		const trigger = container.querySelector('[data-testid="trigger"]')!;
		expect(trigger).not.toHaveAttribute("aria-labelledby");

		hydrateOnPage(container, SelectPage, {});

		await expect
			.element(page.elementLocator(trigger))
			.toHaveAttribute("aria-labelledby", container.querySelector('[data-testid="label"]')!.id);
	});
});
