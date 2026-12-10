// ScrollArea's server HTML on the page and its hydration: the viewport out of the tab order until
// it is measured, the scrollbars and the corner appearing once it is, and the server's ids kept.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import {
	hydrateOnPage,
	renderOnServer,
	serverHtmlOnPage,
	ssrHydration,
} from "../../kit/kit-server.js";
import ScrollAreaPage from "./fixtures/scroll-area-page.svelte";

const PAGE = new URL("./fixtures/scroll-area-page.svelte", import.meta.url);

describe("ScrollArea hydration", () => {
	it("leaves the viewport out of the tab order in the server HTML", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));

		expect(container.querySelector("[tabindex]")).toHaveAttribute("tabindex", "-1");
		expect(container.querySelector("[data-orientation]")).toBe(null);
	});

	it("measures the viewport once hydrated: a tab stop, with its scrollbars", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE));
		hydrateOnPage(container, ScrollAreaPage, {});
		const screen = page.elementLocator(container);

		await expect
			.element(container.querySelector<HTMLElement>("[tabindex]")!)
			.toHaveAttribute("tabindex", "0");
		await expect
			.element(container.querySelector<HTMLElement>('[data-orientation="vertical"]')!)
			.toBeInTheDocument();
		await expect
			.element(container.querySelector<HTMLElement>('[data-orientation="horizontal"]')!)
			.toBeInTheDocument();
		await expect.element(screen.getByText("A long list of release notes.")).toBeInTheDocument();
	});

	it("keeps the server's ids through hydration", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(ScrollAreaPage, {}, html);
		const ids = (snapshot: typeof before) =>
			snapshot.map((element) => element.data["data-id"]).filter(Boolean);

		expect(ids(before)).not.toHaveLength(0);
		expect(ids(after)).toEqual(expect.arrayContaining(ids(before)));
	});
});
