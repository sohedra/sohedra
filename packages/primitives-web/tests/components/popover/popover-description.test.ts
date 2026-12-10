// Popover.Description: its id, the user's or the generated one, which the popup's
// aria-describedby names.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverLabelRender from "./fixtures/popover-label-render.svelte";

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

	describe("prop: render", () => {
		it("describes the popup with the id of its render element", async () => {
			await render(PopoverLabelRender, { part: "description", id: "custom" });

			await expect.element(page.getByText("Description")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("dialog")).toHaveAttribute("aria-describedby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(PopoverLabelRender, { part: "description", removeId: true });

			await expect.element(page.getByText("Description")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("dialog")).not.toHaveAttribute("aria-describedby");
		});
	});

	describe("with two descriptions", () => {
		it("doesn't let an older description without an id clear the newer description", async () => {
			const screen = await render(PopoverLabelRender, { part: "description", two: true });

			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");

			await screen.rerender({ oldRender: true, removeId: true });
			await expect.element(page.getByText("Old")).not.toHaveAttribute("id");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");
		});

		it("doesn't let an older description that unmounts clear the newer description", async () => {
			const screen = await render(PopoverLabelRender, { part: "description", two: true });

			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");

			await screen.rerender({ withOld: false });
			await expect.element(page.getByText("Old")).not.toBeInTheDocument();
			await expect.element(popup).toHaveAttribute("aria-describedby", "new-description");
		});
	});
});
