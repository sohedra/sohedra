// ContextMenu's server HTML hydrated in the browser: a right click on the hydrated trigger area
// opens the menu.

import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ContextMenuPage from "./fixtures/context-menu-page.svelte";

describe("ContextMenu hydration", () => {
	it("opens from the hydrated trigger area", async () => {
		const container = serverHtmlOnPage(
			await renderOnServer(new URL("./fixtures/context-menu-page.svelte", import.meta.url)),
		);

		hydrateOnPage(container, ContextMenuPage, {});

		await userEvent.click(page.getByText("Right-click here"), {
			button: "right",
		});
		await expect.element(page.getByRole("menu")).toBeVisible();
	});
});
