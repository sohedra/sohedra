// Toggle's server HTML on the page and its hydration: the same accessibility tree before and after,
// without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import TogglePage from "./fixtures/toggle-page.svelte";

const PAGE = new URL("./fixtures/toggle-page.svelte", import.meta.url);

describe("Toggle hydration", () => {
	it("shows the same tree before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- button "Bold"
			- button "Italic"
		`);

		hydrateOnPage(container, TogglePage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- button "Bold"
			- button "Italic"
		`);
	});
});
