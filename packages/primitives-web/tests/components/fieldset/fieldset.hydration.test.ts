// Fieldset's server HTML on the page and its hydration: each fieldset is named by its legend before
// and after hydration, keeps the server's ids, and hydrates without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import FieldsetDemo from "./fixtures/fieldset-demo.svelte";
import FieldsetPage from "./fixtures/fieldset-page.svelte";

const PAGE = new URL("./fixtures/fieldset-page.svelte", import.meta.url);
const DEMO = new URL("./fixtures/fieldset-demo.svelte", import.meta.url);

describe("Fieldset hydration", () => {
	it("names each fieldset by its legend before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- group "Billing":
			  - text: Billing Name
			  - textbox "Name"
			  - group "Shipping":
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

	it("drops the legend it named on the server once hydrated without one", async () => {
		const props = { root: { "data-testid": "fieldset" }, legend: false as const };
		const html = await renderOnServer(DEMO, props);

		// `ssrHydration` throws if hydration logs a warning.
		ssrHydration(FieldsetDemo, props, html, (container) => {
			expect(container.querySelector('[data-testid="fieldset"]')).not.toHaveAttribute(
				"aria-labelledby",
			);
		});
	});

	it("keeps aria-labelledby from the legend's generated id through hydration", async () => {
		const props = { root: { "data-testid": "fieldset" }, legend: { "data-testid": "legend" } };
		const html = await renderOnServer(DEMO, props);

		// The server HTML: the legend has its id, which the fieldset names.
		const server = document.createElement("div");
		server.innerHTML = html;
		const serverLegendId = server.querySelector('[data-testid="legend"]')!.id;
		expect(serverLegendId).not.toBe("");
		expect(server.querySelector('[data-testid="fieldset"]')).toHaveAttribute(
			"aria-labelledby",
			serverLegendId,
		);

		// `ssrHydration` throws if hydration logs a warning.
		const { before, after } = ssrHydration(FieldsetDemo, props, html, (container) => {
			const legend = container.querySelector('[data-testid="legend"]')!;
			expect(legend.id).toBe(serverLegendId);
			expect(container.querySelector('[data-testid="fieldset"]')).toHaveAttribute(
				"aria-labelledby",
				serverLegendId,
			);
		});
		expect(after).toEqual(before);
	});
});
