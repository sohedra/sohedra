// Toolbar's server HTML on the page and its hydration: the same accessibility tree before and after,
// without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ToolbarPage from "./fixtures/toolbar-page.svelte";

const PAGE = new URL("./fixtures/toolbar-page.svelte", import.meta.url);

describe("Toolbar hydration", () => {
	it("shows the same tree before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- toolbar "Formatting":
			  - group "History":
			    - button "Undo"
			    - button "Redo" [disabled]
			  - separator
			  - group "Style":
			    - button "Bold" [pressed]
			  - separator
			  - link "Help":
			    - /url: "#help"
			  - textbox "Font size": "12"
		`);

		hydrateOnPage(container, ToolbarPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- toolbar "Formatting":
			  - group "History":
			    - button "Undo"
			    - button "Redo" [disabled]
			  - separator
			  - group "Style":
			    - button "Bold" [pressed]
			  - separator
			  - link "Help":
			    - /url: "#help"
			  - textbox "Font size": "12"
		`);
	});
});
