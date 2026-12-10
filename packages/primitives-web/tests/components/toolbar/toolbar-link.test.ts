// Toolbar.Link: a link that is an item of the toolbar's navigation.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Link", () => {
	describe("ARIA attributes", () => {
		it("renders an anchor", async () => {
			await render(ToolbarFixture, {
				items: [{ kind: "link", props: { "data-testid": "link", href: "https://example.com" } }],
			});

			expect(page.getByTestId("link").element()).toBe(page.getByRole("link").element());
		});
	});
});
