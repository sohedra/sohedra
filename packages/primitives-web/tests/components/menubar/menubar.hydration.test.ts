// Menubar's server HTML hydrated in the browser: a hydrated trigger opens its menu, and the arrow
// keys move between the triggers.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import MenubarPage from "./fixtures/menubar-page.svelte";

describe("Menubar hydration", () => {
	it("opens a menu from a hydrated trigger and moves between triggers", async () => {
		const container = serverHtmlOnPage(
			await renderOnServer(new URL("./fixtures/menubar-page.svelte", import.meta.url)),
		);

		hydrateOnPage(container, MenubarPage, {});

		await userEvent.click(page.getByRole("menuitem", { name: "File" }));
		await expect.element(page.getByRole("menuitem", { name: "New" })).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("menuitem", { name: "File" })).toHaveFocus();
		await userEvent.keyboard("{ArrowRight}");
		await expect.element(page.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
	});
});
