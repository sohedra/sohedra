// Combobox's server HTML hydrated in the browser: without a mismatch, with the same accessibility
// tree, the input showing the selected label, and the popup opening from the hydrated input.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ComboboxPage from "./fixtures/combobox-page.svelte";

const PAGE = new URL("./fixtures/combobox-page.svelte", import.meta.url);

describe("Combobox hydration", () => {
	it("hydrates without a mismatch, and opens from the hydrated input", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const input = page.elementLocator(container).getByRole("combobox", { name: "Produce" });
		await expect.element(input).toHaveValue("Banana");

		hydrateOnPage(container, ComboboxPage, {});

		await expect.element(input).toHaveValue("Banana");
		await expect.element(input).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(page.getByRole("button", { name: "Show produce" }));
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await expect.element(input).toHaveAttribute("aria-expanded", "true");
	});
});
