// Popover.Popup's names: the Title labels it and the Description describes it; its id, the user's
// or the generated one, which the trigger's aria-controls names; and the keys it keeps from a
// toolbar around its trigger.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import PopoverDemo from "./fixtures/popover-demo.svelte";
import PopoverInToolbar from "./fixtures/popover-in-toolbar.svelte";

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

	// The toolbar's arrow keys would move its tab stop and pull focus out of the open popup.
	describe("inside a toolbar", () => {
		it.each([
			{ where: "outside", portalInside: false },
			{ where: "inside", portalInside: true },
		])(
			"keeps the toolbar's keys from it when the Portal places the popup $where the toolbar",
			async ({ portalInside }) => {
				await render(PopoverInToolbar, { portalInside });
				const toolbar = page.getByRole("toolbar").element();

				// The toolbar itself still moves with the same key, so the case can't pass on an inert one.
				(page.getByRole("button", { name: "First" }).element() as HTMLElement).focus();
				await userEvent.keyboard("{ArrowRight}");
				const trigger = page.getByRole("button", { name: "Open" });
				await expect.element(trigger).toHaveFocus();

				await userEvent.keyboard("{Enter}");
				const inside = page.getByRole("button", { name: "Inside" });
				await expect.element(inside).toHaveFocus();
				expect(toolbar.contains(inside.element())).toBe(portalInside);

				await userEvent.keyboard("{ArrowRight}");
				await nextTask();

				await expect.element(inside).toHaveFocus();
				await expect.element(page.getByRole("button", { name: "Last" })).not.toHaveFocus();
			},
		);
	});
});
