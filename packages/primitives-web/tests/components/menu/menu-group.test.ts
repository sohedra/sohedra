// Menu.Group: renders a div with the

import { createRawSnippet } from "svelte";
// Menu.Group: renders a div with the `group` role
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

describe("Menu.Group", () => {
	it("renders a div with the `group` role", async () => {
		await render(Menu.Group, {
			children: createRawSnippet(() => ({
				render: () => "<span>Group</span>",
			})),
		});
		expect(page.getByRole("group").element()).toBeVisible();
	});
});
