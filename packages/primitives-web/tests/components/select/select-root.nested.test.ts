// Select.Root inside a Popover: choosing an item, Escape and a press that drags out of the select
// leave the popover open, and one press outside both closes it.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { holdPointer } from "../../kit/kit-pointer.js";
import SelectInPopover from "./fixtures/select-in-popover.svelte";

const APPLES = [
	{ value: "gala", label: "Gala" },
	{ value: "fuji", label: "Fuji" },
];

const selectTrigger = () => page.getByTestId("select-trigger");
const listbox = () => page.getByRole("listbox");
const popoverPopup = () => page.getByTestId("popover-popup");
const outside = () => page.getByRole("button", { name: "Outside" });

/** Presses on the select's trigger and releases over the item named `name`, as one drag. */
async function pressAndReleaseOn(name: string) {
	await userEvent.hover(selectTrigger());
	const press = await holdPointer();
	const option = page.getByRole("option", { name });
	await expect.element(option).toBeVisible();
	await userEvent.hover(option);
	await press.release();
}

describe("Select.Root", () => {
	describe("inside a Popover", () => {
		it("lets one outside press close the popover after an aligned select reopened", async () => {
			await render(SelectInPopover, {
				popoverProps: { defaultOpen: true },
				selectProps: { defaultValue: "gala" },
				items: APPLES,
			});

			await pressAndReleaseOn("Gala");
			await userEvent.click(page.getByRole("option", { name: "Fuji" }));
			await expect.poll(() => listbox().query()).toBe(null);
			expect(popoverPopup().query()).not.toBe(null);

			await userEvent.click(outside());

			await expect.poll(() => popoverPopup().query()).toBe(null);
		});

		it("lets one outside press close the popover after a selected select reopened", async () => {
			await render(SelectInPopover, {
				variant: "listed",
				popoverPopupProps: { initialFocus: false },
				items: [...APPLES, { value: "honeycrisp", label: "Honeycrisp" }],
			});
			await userEvent.click(page.getByRole("button", { name: "Open popover" }));
			await expect.element(popoverPopup()).toBeVisible();
			await userEvent.click(selectTrigger());
			await userEvent.click(page.getByRole("option", { name: "Gala" }));
			await expect.poll(() => listbox().query()).toBe(null);

			await pressAndReleaseOn("Gala");
			await userEvent.click(page.getByRole("option", { name: "Fuji" }));
			await expect.poll(() => listbox().query()).toBe(null);
			await userEvent.click(outside());

			await expect.poll(() => popoverPopup().query()).toBe(null);
		});

		it("keeps a modal popover open when an item of a non-modal select is chosen", async () => {
			await render(SelectInPopover, {
				popoverProps: { defaultOpen: true, modal: true },
				selectProps: { modal: false },
			});
			await userEvent.click(selectTrigger());
			await expect.element(listbox()).toBeVisible();

			await userEvent.click(page.getByRole("option", { name: "Two" }));

			await expect.poll(() => listbox().query()).toBe(null);
			expect(popoverPopup().query()).not.toBe(null);
		});

		it("closes only a non-modal select on Escape", async () => {
			await render(SelectInPopover, {
				popoverProps: { defaultOpen: true },
				selectProps: { modal: false },
			});
			await userEvent.click(selectTrigger());
			await expect.element(listbox()).toBeVisible();

			await userEvent.keyboard("{Escape}");

			await expect.poll(() => listbox().query()).toBe(null);
			expect(popoverPopup().query()).not.toBe(null);
		});

		it("returns focus to the button that opened the select", async () => {
			await render(SelectInPopover, {
				variant: "programmatic",
				popoverProps: { defaultOpen: true },
			});
			const selectOpener = page.getByRole("button", { name: "Open select programmatically" });
			await userEvent.click(selectOpener);
			await expect.poll(() => listbox().query()).not.toBe(null);

			await userEvent.click(page.getByRole("option", { name: "Two" }));

			await expect.poll(() => listbox().query()).toBe(null);
			await expect.element(selectOpener).toHaveFocus();
			expect(popoverPopup().query()).not.toBe(null);
		});

		it("lets the next outside press close the popover after a drag out of a modal select", async () => {
			await render(SelectInPopover, { popoverProps: { defaultOpen: true } });
			await userEvent.hover(selectTrigger());
			const press = await holdPointer();
			await expect.element(listbox()).toBeVisible();

			// The modal select's backdrop covers the button: the pointer moves there regardless.
			await userEvent.hover(outside(), { force: true });
			await press.release();
			await expect.poll(() => listbox().query()).toBe(null);
			expect(popoverPopup().query()).not.toBe(null);

			await userEvent.click(outside());

			await expect.poll(() => popoverPopup().query()).toBe(null);
		});
	});
});
