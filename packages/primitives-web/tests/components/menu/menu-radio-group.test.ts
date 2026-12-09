// Menu.RadioGroup: renders a div with the `group` role

import { createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

describe("Menu.RadioGroup", () => {
	it("renders a div with the `group` role", async () => {
		await render(Menu.RadioGroup, {
			children: createRawSnippet(() => ({
				render: () => "<span>Group</span>",
			})),
		});
		expect(page.getByRole("group").element()).toBeVisible();
	});
});
