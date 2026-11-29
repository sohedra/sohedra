// A right-to-left page's server HTML and its hydration: the radio group keeps its tree without a
// mismatch, and after hydration the arrow keys move through it right to left.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import DirectionProviderPage from "./fixtures/direction-provider-page.svelte";

const PAGE = new URL("./fixtures/direction-provider-page.svelte", import.meta.url);

describe("DirectionProvider hydration", () => {
	it("keeps the page's tree, and the arrow keys follow the direction once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		const tree = page.elementLocator(container);
		const snapshot = `
			- text: Size
			- radiogroup "Size":
			  - radio "small" [checked]
			  - text: small
			  - radio "large"
			  - text: large
		`;
		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);

		hydrateOnPage(container, DirectionProviderPage, {});

		await expect.element(tree).toMatchAriaInlineSnapshot(snapshot);
		const radios = tree.getByRole("radio");
		(radios.first().element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowLeft}");
		await expect.element(radios.last()).toHaveFocus();
	});
});
