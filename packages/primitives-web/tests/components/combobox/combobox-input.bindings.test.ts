// Combobox.Input (bindings): keeps the previous filter while closing after typing clears an outside
// input

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { animateClosing } from "../../kit/kit-style.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("Sohedra", () => {
		// The `setOpen` reads the query of the render the keystroke happened in, so the close
		// that clearing the input causes keeps filtering by the query before the keystroke.
		it("keeps the previous filter while closing after typing clears an outside input", async () => {
			animateClosing(".animation-test-popup", "10s");
			await render(ComboboxTree, {
				items: ["apple", "banana", "cherry"],
				rootProps: { openOnInputClick: false },
				popupProps: { class: "animation-test-popup" },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(2));

			await userEvent.keyboard("{Backspace}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));
			expect(input).toHaveValue("");
			expect(
				page
					.getByRole("option", { includeHidden: true })
					.elements()
					.map((option) => option.textContent),
			).toEqual(["apple", "banana"]);
		});
	});
});
