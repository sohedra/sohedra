// Popover.Description: its id, the user's or the generated one, which the popup's
// aria-describedby names.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PopoverDemo from "./fixtures/popover-demo.svelte";

describe("Popover.Description", () => {
	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the popup is described by when it is %s",
			async (id) => {
				await render(PopoverDemo, {
					open: true,
					description: "Description",
					descriptionProps: { id },
				});

				const descriptionId = page.getByText("Description").element().id;
				expect(descriptionId).not.toBe("");
				await expect
					.element(page.getByRole("dialog"))
					.toHaveAttribute("aria-describedby", descriptionId);
			},
		);

		it("describes the popup with the user's id", async () => {
			await render(PopoverDemo, {
				open: true,
				description: "Description",
				descriptionProps: { id: "custom-description" },
			});

			await expect
				.element(page.getByText("Description"))
				.toHaveAttribute("id", "custom-description");
			await expect
				.element(page.getByRole("dialog"))
				.toHaveAttribute("aria-describedby", "custom-description");
		});
	});
});
