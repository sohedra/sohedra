// Meter's server HTML on the page and its hydration: the meter keeps its value, gets its label link
// from the claimed label and shows the page's own number format, without a mismatch.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	elementWithText,
	formattedOnServerAs,
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
} from "../../kit/kit-server.js";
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

	it("shows the page's own format of a value a server formatted in another locale", async () => {
		const percent = { style: "percent" } as const;
		const browser = new Intl.NumberFormat(undefined, percent).format(0.4);
		const server = new Intl.NumberFormat("de-DE", percent).format(0.4);
		const html = await renderOnServer(PAGE);
		// The test server formats as the page does; the HTML is made to read as a German server's.
		expect(html).toContain(`>${browser}<`);
		const container = serverHtmlOnPage(formattedOnServerAs(html, browser, server));
		const value = elementWithText(container, server);

		hydrateOnPage(container, MeterPage, {});

		// The server's text node is kept, and shows the page's format.
		await expect.poll(() => value.textContent).toBe(browser);
		expect(container.contains(value)).toBe(true);
		await expect
			.element(page.elementLocator(container).getByRole("meter"))
			.toHaveAttribute("aria-valuetext", browser);
	});
});
