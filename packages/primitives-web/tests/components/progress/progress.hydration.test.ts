// Progress's server HTML on the page and its hydration: the progress bar keeps its value and gets
// its label link from the claimed label, without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import ProgressPage from "./fixtures/progress-page.svelte";

const PAGE = new URL("./fixtures/progress-page.svelte", import.meta.url);

describe("Progress hydration", () => {
	it("names the progress bar by its label once hydrated, keeping its value", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`- progressbar: Uploading x`);

		hydrateOnPage(container, ProgressPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`- progressbar "Uploading": Uploading x`);
		await expect.element(tree.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
	});
});
