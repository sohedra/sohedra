// Combobox.Group: should render group with label; should associate label with group

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import ComboboxGroupTree from "./fixtures/combobox-group-tree.svelte";

describe("Combobox.Group", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("should render group with label", async () => {
		await render(ComboboxGroupTree, {
			wrap: "positioner",
			labels: [{ key: "label", text: "Fruits" }],
			items: ["apple", "banana"],
		});

		expect(page.getByRole("group").element()).toHaveAttribute("aria-labelledby");
		expect(page.getByText("Fruits", { exact: true }).element()).toBeVisible();
	});

	it("should associate label with group", async () => {
		await render(ComboboxGroupTree, {
			wrap: "positioner",
			labels: [{ key: "label", text: "Vegetables" }],
			items: ["carrot", "lettuce"],
		});

		const Group = page.getByRole("group").element();
		const label = page.getByText("Vegetables", { exact: true }).element();
		expect(Group).toHaveAttribute("aria-labelledby", label.id);
	});
});
