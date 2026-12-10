// Select.Group: a group named by its label.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";

describe("Select.Group", () => {
	it("renders the group with its label shown", async () => {
		await render(SelectDemo, {
			open: true,
			groups: [
				{
					label: "Fruits",
					items: [
						{ value: "apple", label: "Apple" },
						{ value: "banana", label: "Banana" },
					],
				},
			],
		});

		await expect.element(page.getByRole("group")).toHaveAttribute("aria-labelledby");
		await expect.element(page.getByText("Fruits")).toBeVisible();
	});

	it("is labelled by its label's id", async () => {
		await render(SelectDemo, {
			open: true,
			groups: [
				{
					label: "Vegetables",
					items: [
						{ value: "carrot", label: "Carrot" },
						{ value: "lettuce", label: "Lettuce" },
					],
				},
			],
		});

		const label = page.getByText("Vegetables");
		await expect.element(label).toBeVisible();
		await expect
			.element(page.getByRole("group"))
			.toHaveAttribute("aria-labelledby", label.element().id);
	});
});
