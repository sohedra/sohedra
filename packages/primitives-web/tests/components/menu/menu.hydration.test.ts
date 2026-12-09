// Menu's server HTML hydrated in the browser: the page's trigger opens its menu once hydrated, and
// an open filterable menu with no items shows its Empty message after hydration.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import MenuFilterRootCSsrEmpty from "./fixtures/menu-filter-root-c-ssr-empty.svelte";
import MenuPage from "./fixtures/menu-page.svelte";

describe("Menu hydration", () => {
	it("hydrates the page's trigger, which then opens its menu", async () => {
		const container = serverHtmlOnPage(
			await renderOnServer(new URL("./fixtures/menu-page.svelte", import.meta.url)),
		);
		const trigger = page.getByRole("button", { name: "File" });
		await expect.element(trigger).toHaveAttribute("aria-expanded", "false");

		hydrateOnPage(container, MenuPage, {});

		await userEvent.click(trigger);
		await expect.element(page.getByRole("menu", { name: "File" })).toBeVisible();
		await expect.element(trigger).toHaveAttribute("aria-expanded", "true");
	});

	it("shows the empty state after hydration when no items are rendered", async () => {
		const container = serverHtmlOnPage(
			await renderOnServer(
				new URL("./fixtures/menu-filter-root-c-ssr-empty.svelte", import.meta.url),
			),
		);
		expect(page.getByTestId("empty").query()).toBe(null);

		hydrateOnPage(container, MenuFilterRootCSsrEmpty, {});

		await expect.element(page.getByTestId("empty")).toHaveTextContent("No actions found");
	});
});
