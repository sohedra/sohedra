// Meter's server HTML on the page and its hydration: the meter keeps its value and gets its label
// link from the claimed label, without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import MeterPage from "./fixtures/meter-page.svelte";

const PAGE = new URL("./fixtures/meter-page.svelte", import.meta.url);

describe("Meter hydration", () => {
	it("names the meter by its label once hydrated, keeping its value", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`- meter: Storage used x`);

		hydrateOnPage(container, MeterPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`- meter "Storage used": Storage used x`);
		await expect.element(tree.getByRole("meter")).toHaveAttribute("aria-valuenow", "40");
	});
});
