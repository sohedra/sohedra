// Combobox.Item (pointer): highlights an item on mouse move by default; does not highlight items
// from mouse movement when disabled

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: highlightItemOnHover", () => {
		it("highlights an item on mouse move by default", async () => {
			await render(ComboboxTree, { items: fruits });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);

			const banana = page.getByRole("option", { name: "banana" }).element();
			dispatch(banana, "mousemove", { movementX: 1, movementY: 1 });

			await vi.waitFor(() => expect(banana).toHaveAttribute("data-highlighted"));
			expect(input.getAttribute("aria-activedescendant")).toBe(banana.id);
		});

		it("does not highlight items from mouse movement when disabled", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { highlightItemOnHover: false },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			await userEvent.click(input);

			const banana = page.getByRole("option", { name: "banana" }).element();
			dispatch(banana, "mousemove", { movementX: 1, movementY: 1 });

			await vi.waitFor(() => expect(input).not.toHaveAttribute("aria-activedescendant"));
			expect(banana).not.toHaveAttribute("data-highlighted");
		});
	});
});
