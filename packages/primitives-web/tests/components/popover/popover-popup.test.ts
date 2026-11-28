// Popover.Popup's names: the Title labels it and the Description describes it; and its id, the
// user's or the generated one, which the trigger's aria-controls names.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import PopoverDemo from "./fixtures/popover-demo.svelte";

describe("Popover.Popup", () => {
	it("is labelled by the Title's id", async () => {
		await render(PopoverDemo, { open: true, title: "Title" });

		const id = page.getByText("Title").element().id;
		await expect.element(page.getByRole("dialog")).toHaveAttribute("aria-labelledby", id);
	});

	it("is described by the Description's id", async () => {
		await render(PopoverDemo, { open: true, description: "Description" });

		const id = page.getByText("Description").element().id;
		await expect.element(page.getByRole("dialog")).toHaveAttribute("aria-describedby", id);
	});

	describe("prop: id", () => {
		it.each([undefined, null])(
			"keeps the generated id the trigger controls when it is %s",
			async (id) => {
				await render(PopoverDemo, { popupProps: { id } });
				const trigger = page.getByRole("button", { name: "Toggle" });
				await userEvent.click(trigger);

				await expect.element(page.getByRole("dialog")).toBeInTheDocument();
				const popupId = page.getByRole("dialog").element().id;
				expect(popupId).not.toBe("");
				await expect.element(trigger).toHaveAttribute("aria-controls", popupId);
			},
		);

		it("renders the user's id, which the trigger controls", async () => {
			await render(PopoverDemo, { popupProps: { id: "custom-popup" } });
			const trigger = page.getByRole("button", { name: "Toggle" });
			await userEvent.click(trigger);

			await expect.element(page.getByRole("dialog")).toHaveAttribute("id", "custom-popup");
			await expect.element(trigger).toHaveAttribute("aria-controls", "custom-popup");
		});
	});
});
