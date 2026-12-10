// NumberField's server HTML on the page and its hydration: the formatted text, the hidden input's
// number and the label's link before and after, the server's ids kept, and a step after it.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import NumberFieldPage from "./fixtures/number-field-page.svelte";

const PAGE = new URL("./fixtures/number-field-page.svelte", import.meta.url);

const PRICE = {
	label: "Price",
	name: "price",
	value: 1234.5,
	max: 10000,
	locale: "en-US",
	format: { style: "currency", currency: "USD" } as Intl.NumberFormatOptions,
};

describe("NumberField hydration", () => {
	it("shows the formatted value from the server and keeps it through hydration", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, PRICE));
		const tree = page.elementLocator(container);
		const input = container.querySelector<HTMLInputElement>("input[aria-roledescription]")!;
		const hidden = container.querySelector<HTMLInputElement>('input[type="number"]')!;
		const label = container.querySelector("label")!;
		expect(input.value).toBe("$1,234.50");
		expect(hidden.value).toBe("1234.5");
		expect(hidden.name).toBe("price");
		expect(label).toHaveAttribute("for", input.id);
		expect(input).toHaveAttribute("inputmode", "numeric");
		await expect.element(tree.getByRole("textbox", { name: "Price" })).toBeInTheDocument();

		hydrateOnPage(container, NumberFieldPage, PRICE);

		const hydrated = tree.getByRole("textbox", { name: "Price" }).element() as HTMLInputElement;
		expect(hydrated).toBe(input);
		expect(hydrated.value).toBe("$1,234.50");
		expect(label).toHaveAttribute("for", hydrated.id);

		await userEvent.click(tree.getByRole("button", { name: "Increase" }));
		expect(hydrated.value).toBe("$1,235.50");
		expect(hidden.value).toBe("1235.5");
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE, PRICE);
		const { before, after } = ssrHydration(NumberFieldPage, PRICE, html);
		const ids = (snapshot: typeof before) => snapshot.map((element) => element.id).filter(Boolean);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
