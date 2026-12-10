// Separator's server HTML on the page and its hydration: both separators keep their role and
// orientation before and after, without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import SeparatorPage from "./fixtures/separator-page.svelte";

const PAGE = new URL("./fixtures/separator-page.svelte", import.meta.url);

describe("Separator hydration", () => {
	it("shows the same separators before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		const snapshot = `
			- paragraph: Above
			- separator
			- paragraph: Below
			- text: Left
			- separator
			- text: Right
		`;
		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);

		hydrateOnPage(container, SeparatorPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);
		await expect
			.element(page.elementLocator(container).getByRole("separator").last())
			.toHaveAttribute("aria-orientation", "vertical");
	});
});
