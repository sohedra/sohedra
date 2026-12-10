// Autocomplete's server HTML hydrated in the browser: without a mismatch, keeping the input's
// text, and suggesting from the hydrated input.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import AutocompletePage from "./fixtures/autocomplete-page.svelte";

const PAGE = new URL("./fixtures/autocomplete-page.svelte", import.meta.url);

describe("Autocomplete hydration", () => {
	it("hydrates without a mismatch, and suggests from the hydrated input", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, { defaultValue: "Ch" }));
		const input = page.elementLocator(container).getByRole("combobox", { name: "Produce" });
		await expect.element(input).toHaveValue("Ch");

		hydrateOnPage(container, AutocompletePage, { defaultValue: "Ch" });

		await expect.element(input).toHaveValue("Ch");
		// The server's value attribute leaves the caret at the start: move it to the end to type.
		await userEvent.click(input);
		await userEvent.keyboard("{End}e");
		await expect.element(page.getByRole("option", { name: "Cherry" })).toBeVisible();
		await expect.element(page.getByRole("option", { name: "Apple" })).not.toBeInTheDocument();
	});
});
