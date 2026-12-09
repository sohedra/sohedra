// Combobox.Popup (pointer): dismisses the popup when clicking a plain wrapper around the input;
// does not dismiss when pressing portalled content inside the popup but outside the list; does not
// dismiss when pressing content inside a nested popover

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxPopupExtras from "./fixtures/combobox-popup-extras.svelte";
import ComboboxWrappedInput from "./fixtures/combobox-wrapped-input.svelte";

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("dismisses the popup when clicking a plain wrapper around the input", async () => {
		await render(ComboboxWrappedInput, { wrapper: "div" });

		await userEvent.click(page.getByRole("button", { name: "Open" }).element());
		expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

		await userEvent.click(page.getByTestId("pad").element());

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").query()).toBe(null);
		});
	});

	// React portal event propagation (useDismiss.ts:235): see the file header.
	// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
	it.skip("does not dismiss when pressing portalled content inside the popup but outside the list", async () => {
		await render(ComboboxPopupExtras, { extra: "portalled-text" });

		await userEvent.click(page.getByText("Portalled content", { exact: true }).element());

		expect(page.getByRole("listbox").element()).not.toBe(null);
	});

	it("does not dismiss when pressing content inside a nested popover", async () => {
		await render(ComboboxPopupExtras, { extra: "popover" });

		await userEvent.click(page.getByRole("button", { name: "Open nested popover" }).element());

		await userEvent.click(
			await vi.waitFor(() =>
				page.getByRole("button", { name: "Nested focusable content" }).element(),
			),
		);

		expect(page.getByRole("listbox").element()).not.toBe(null);
	});
});
