// Field's server HTML on the page and its hydration: the accessibility tree before and after, the
// ids kept, and hydration without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import FieldPage from "./fixtures/field-page.svelte";

const PAGE = new URL("./fixtures/field-page.svelte", import.meta.url);

describe("Field hydration", () => {
	it("names each control by its label before and after hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);

		hydrateOnPage(container, FieldPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Email
			- textbox "Email": ada@example.com
			- paragraph: We never share it.
			- text: Enter a valid email. News
			- switch "News"
		`);
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(FieldPage, {}, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
