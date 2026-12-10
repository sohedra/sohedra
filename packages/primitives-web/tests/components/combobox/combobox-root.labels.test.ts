// Combobox.Root (labels): sets all aria attributes on the input when closed; sets all aria
// attributes on the input when open; sets aria-expanded on the input when rendered inline and open;
// sets the popup type on the input when rendered inline as a grid; keeps the input expanded when…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxTree from "./fixtures/combobox-tree.svelte";

const spec = (value: string) => ({ value, text: value });

function getTriggerButton() {
	return page
		.getByRole("combobox")
		.elements()
		.find((element) => element.tagName === "BUTTON")!;
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("aria attributes", () => {
		it("sets all aria attributes on the input when closed", async () => {
			await render(ComboboxTree, { rendered: [] });

			const input = page.getByTestId("input").element();

			expect(input).toHaveAttribute("role", "combobox");
			expect(input).toHaveAttribute("aria-expanded", "false");
			expect(input).toHaveAttribute("aria-autocomplete", "list");
			expect(input).toHaveAttribute("aria-haspopup", "listbox");
			expect(input).not.toHaveAttribute("aria-controls");
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("sets all aria attributes on the input when open", async () => {
			await render(ComboboxTree, { rendered: [], rootProps: { defaultOpen: true } });

			const input = page.getByTestId("input").element();
			const listbox = page.getByRole("listbox").element();

			expect(input).toHaveAttribute("role", "combobox");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-autocomplete", "list");
			expect(input).toHaveAttribute("aria-haspopup", "listbox");
			expect(input).toHaveAttribute("aria-controls", listbox.id);
			expect(input).not.toHaveAttribute("aria-activedescendant");
		});

		it("sets aria-expanded on the input when rendered inline and open", async () => {
			await render(ComboboxTree, {
				bareList: true,
				rendered: [],
				rootProps: { inline: true, open: true },
			});

			const input = page.getByTestId("input").element();
			const listbox = page.getByRole("listbox").element();

			expect(input).toHaveAttribute("role", "combobox");
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);
		});

		it("sets the popup type on the input when rendered inline as a grid", async () => {
			await render(ComboboxTree, {
				bareList: true,
				rendered: [],
				rootProps: { inline: true, open: true, grid: true },
			});

			const input = page.getByTestId("input").element();
			const grid = page.getByRole("grid").element();

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-haspopup", "grid");
			expect(input).toHaveAttribute("aria-controls", grid.id);
		});

		it("keeps the input expanded when rendered inline without the `open` prop", async () => {
			await render(ComboboxTree, {
				bareList: true,
				items: ["apple", "banana"],
				keyed: true,
				rootProps: { inline: true },
			});

			const input = page.getByTestId("input").element();
			const listbox = page.getByRole("listbox").element();

			// The list renders regardless of the internal open state, so the input must not claim
			// to be collapsed before it's interacted with.
			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);

			await userEvent.click(input);

			expect(input).toHaveAttribute("aria-expanded", "true");
			expect(input).toHaveAttribute("aria-controls", listbox.id);
		});

		it("sets correct attributes on the item when highlighted", async () => {
			await render(ComboboxTree, {
				rendered: ["a", "b"].map(spec),
				rootProps: { defaultOpen: true },
			});

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);

			expect(input).not.toHaveAttribute("aria-activedescendant");

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
					"aria-selected",
					"false",
				);
			});
			expect(page.getByRole("option", { name: "b" }).element()).toHaveAttribute(
				"aria-selected",
				"false",
			);
			expect(input).toHaveAttribute(
				"aria-activedescendant",
				page.getByRole("option", { name: "a" }).element().id,
			);

			await userEvent.keyboard("{Enter}");
			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
					"aria-selected",
					"true",
				);
			});
			expect(page.getByRole("option", { name: "b" }).element()).toHaveAttribute(
				"aria-selected",
				"false",
			);
		});

		it("sets aria-controls to the dialog popup on trigger", async () => {
			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				rendered: [],
				rootProps: { defaultOpen: true },
			});

			const trigger = getTriggerButton();
			const popup = page.getByRole("dialog").element();

			expect(popup.id).not.toBe("");
			expect(trigger).toHaveAttribute("aria-controls", popup.id);
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(trigger).toHaveAttribute("aria-expanded", "false");
			});
			expect(trigger).not.toHaveAttribute("aria-controls");
		});

		it("points aria-controls at a custom popup id on the trigger", async () => {
			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				rendered: [],
				popupProps: { id: "custom-popup-id" },
				rootProps: { defaultOpen: true },
			});

			const trigger = getTriggerButton();
			const popup = page.getByRole("dialog").element();

			expect(popup.id).toBe("custom-popup-id");
			expect(trigger).toHaveAttribute("aria-controls", "custom-popup-id");
		});

		it("points aria-controls at a popup id supplied through the render prop", async () => {
			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				rendered: [],
				popupRenderId: "custom-render-id",
				rootProps: { defaultOpen: true },
			});

			const trigger = getTriggerButton();
			const popup = page.getByRole("dialog").element();

			expect(popup.id).toBe("custom-render-id");
			expect(trigger).toHaveAttribute("aria-controls", "custom-render-id");
		});
	});
});
