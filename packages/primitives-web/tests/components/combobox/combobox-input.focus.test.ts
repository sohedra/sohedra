// Combobox.Input (focus): closes the popup when tabbing out

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { tabOnto } from "../../kit/kit-keyboard.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";

const fruits = [
	{ value: "apple", text: "apple" },
	{ value: "banana", text: "banana" },
];

describe("Combobox.Input", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("interaction behavior", () => {
		it("closes the popup when tabbing out", async () => {
			await render(ComboboxFrame, {
				tree: { rendered: fruits },
				withOutsideAfter: true,
			});

			const input = page.getByRole("combobox").element();
			const button = page.getByTestId("outside").element();

			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await tabOnto(button);

			await vi.waitFor(() => {
				expect(button).toHaveFocus();
			});
			expect(page.getByRole("listbox").query()).toBe(null);

			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await tabOnto(button);

			await vi.waitFor(() => {
				expect(button).toHaveFocus();
			});
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});
});
