// Popover.Title: its id, the user's or the generated one, which the popup's aria-labelledby names.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PopoverDemo from "./fixtures/popover-demo.svelte";

describe("Popover.Title", () => {
	it("leaves a popup rendered without a title or description unnamed and undescribed", async () => {
		await render(PopoverDemo, { open: true });

		const popup = page.getByRole("dialog");
		await expect.element(popup).toBeVisible();
		await expect.element(popup).not.toHaveAttribute("aria-labelledby");
		await expect.element(popup).not.toHaveAttribute("aria-describedby");
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the popup is labelled by when it is %s",
			async (id) => {
				await render(PopoverDemo, { open: true, title: "Title", titleProps: { id } });

				const titleId = page.getByRole("heading", { name: "Title" }).element().id;
				expect(titleId).not.toBe("");
				await expect.element(page.getByRole("dialog")).toHaveAttribute("aria-labelledby", titleId);
			},
		);

		it("labels the popup with the user's id", async () => {
			await render(PopoverDemo, { open: true, title: "Title", titleProps: { id: "custom-title" } });

			await expect.element(page.getByRole("heading")).toHaveAttribute("id", "custom-title");
			await expect
				.element(page.getByRole("dialog"))
				.toHaveAttribute("aria-labelledby", "custom-title");
		});
	});
});
