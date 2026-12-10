// ToggleGroup's server HTML on the page and its hydration: the same accessibility tree before and after,
// without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ToggleGroupPage from "./fixtures/toggle-group-page.svelte";

const PAGE = new URL("./fixtures/toggle-group-page.svelte", import.meta.url);

describe("ToggleGroup hydration", () => {
	it("shows the same tree before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left"
			  - button "Center"
			  - button "Right" [disabled]
		`);

		hydrateOnPage(container, ToggleGroupPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- group "Alignment":
			  - button "Left"
			  - button "Center"
			  - button "Right" [disabled]
		`);
	});
});
