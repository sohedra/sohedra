// Toolbar.Group: its role, and disabling the items in it.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ToolbarFixture from "./fixtures/toolbar-demo.svelte";

describe("Toolbar.Group", () => {
	describe("ARIA attributes", () => {
		it("renders a group", async () => {
			await render(ToolbarFixture, {
				items: [{ kind: "group", props: { "data-testid": "group" }, items: [] }],
			});

			expect(page.getByTestId("group").element()).toBe(page.getByRole("group").element());
		});
	});

	describe("prop: disabled", () => {
		it("disables all toolbar items except links in the group", async () => {
			await render(ToolbarFixture, {
				items: [
					{
						kind: "group",
						props: { disabled: true },
						items: [
							{ kind: "button" },
							{ kind: "link", props: { href: "https://example.com" }, text: "Link" },
							{ kind: "input", props: { defaultValue: "" } },
						],
					},
				],
			});

			[page.getByRole("button").element(), page.getByRole("textbox").element()].forEach(
				(toolbarItem) => {
					expect(toolbarItem).toHaveAttribute("aria-disabled", "true");
					expect(toolbarItem).toHaveAttribute("data-disabled");
				},
			);

			expect(page.getByText("Link", { exact: true }).element()).not.toHaveAttribute(
				"data-disabled",
			);
			expect(page.getByText("Link", { exact: true }).element()).not.toHaveAttribute(
				"aria-disabled",
			);
		});
	});
});
