// Hydration of NavigationMenu's server HTML: a closed menu as a page has it. The server renders it
// when the test runs; a mismatch fails the test.
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";

import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import NavigationMenuPage from "./fixtures/navigation-menu-page.svelte";

const PAGE = new URL("./fixtures/navigation-menu-page.svelte", import.meta.url);

describe("NavigationMenu server rendering", () => {
	it("hydrates a closed menu without warnings and keeps its parts", async () => {
		const html = await renderOnServer(PAGE);
		const { before, after } = ssrHydration(NavigationMenuPage, {}, html, (container) => {
			expect(container.querySelector("nav")).toHaveAttribute("aria-label", "Main");
			for (const trigger of container.querySelectorAll("button")) {
				expect(trigger).toHaveAttribute("aria-expanded", "false");
			}
			expect(page.getByRole("link", { name: "GitHub" }).element()).toBeInTheDocument();
		});
		expect(before.map(({ tag }) => tag)).toEqual([
			"nav",
			"ul",
			"li",
			"button",
			"span",
			"li",
			"button",
			"span",
			"li",
			"a",
		]);
		expect(after).toEqual(before);
	});
});
