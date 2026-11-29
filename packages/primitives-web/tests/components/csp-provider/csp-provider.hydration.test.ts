// A page under a Content Security Policy, from its server HTML: it hydrates without a mismatch,
// and once open, the popup's inline style carries the provider's nonce.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import CspProviderPage from "./fixtures/csp-provider-page.svelte";

const PAGE = new URL("./fixtures/csp-provider-page.svelte", import.meta.url);

describe("CSPProvider hydration", () => {
	it("hydrates the page, and the popup's style takes the nonce", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Fruit
			- combobox: apple
		`);

		hydrateOnPage(container, CspProviderPage, {});

		// The label names the trigger once its claimed id is in the document.
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Fruit
			- combobox "Fruit": apple
		`);
		await userEvent.click(tree.getByRole("combobox"));
		await expect.element(page.getByRole("option", { name: "Pear" })).toBeInTheDocument();
		expect(document.head.querySelector("style[data-sohedra-disable-scrollbar]")).toHaveAttribute(
			"nonce",
			"abc",
		);
	});
});
