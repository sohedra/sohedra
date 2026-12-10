// Input's server HTML on the page and its hydration: the inputs are named before and after, keep
// the server's ids, and hydrate without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import InputPage from "./fixtures/input-page.svelte";

const PAGE = new URL("./fixtures/input-page.svelte", import.meta.url);

describe("Input hydration", () => {
	it("names each input before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: City
			- textbox "City": Ankara
			- textbox "Search"
		`);

		hydrateOnPage(container, InputPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: City
			- textbox "City": Ankara
			- textbox "Search"
		`);
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(InputPage, {}, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
