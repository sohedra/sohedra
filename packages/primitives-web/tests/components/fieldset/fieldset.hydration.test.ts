// Fieldset's server HTML on the page and its hydration: each fieldset is named by its legend once
// hydrated, keeps the server's ids, and hydrates without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import FieldsetPage from "./fixtures/fieldset-page.svelte";

const PAGE = new URL("./fixtures/fieldset-page.svelte", import.meta.url);

describe("Fieldset hydration", () => {
	it("names each fieldset by its legend once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- group:
			  - text: Billing Name
			  - textbox "Name"
			  - group:
			    - text: Shipping Street
			    - textbox "Street"
		`);

		hydrateOnPage(container, FieldsetPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- group "Billing":
			  - text: Billing Name
			  - textbox "Name"
			  - group "Shipping":
			    - text: Shipping Street
			    - textbox "Street"
		`);
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(FieldsetPage, {}, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
