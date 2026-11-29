// Button's server HTML on the page and its hydration: each form keeps its name and disabled state
// before and after, without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ButtonPage from "./fixtures/button-page.svelte";

const PAGE = new URL("./fixtures/button-page.svelte", import.meta.url);

describe("Button hydration", () => {
	it("shows the same buttons before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		const snapshot = `
			- button "Save"
			- button "Disabled" [disabled]
			- button "Focusable when disabled" [disabled]
			- button "Not native"
			- button "Not native, disabled" [disabled]
		`;
		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);

		hydrateOnPage(container, ButtonPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);
	});
});
