// Combobox.ItemIndicator: updates a mounted indicator when its item becomes unselected; mounts only
// while selected when keepMounted is false; preserves the kept-mounted element across selection
// changes; hides the indicator when the item comparator returns undefined

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxIndicatorComparator from "./fixtures/combobox-indicator-comparator.svelte";
import ComboboxIndicatorItems from "./fixtures/combobox-indicator-items.svelte";

describe("Combobox.ItemIndicator", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("updates a mounted indicator when its item becomes unselected", async () => {
		await render(ComboboxIndicatorItems, {
			rootProps: { defaultOpen: true, defaultValue: "apple" },
			items: ["apple", "banana"],
			keepMounted: true,
			indicatorId: "apple-indicator",
			portalKeepMounted: true,
		});

		expect(page.getByTestId("apple-indicator").element()).toHaveAttribute("data-selected");

		await userEvent.click(page.getByRole("option", { name: "banana" }).element());

		expect(page.getByTestId("apple-indicator").element()).not.toHaveAttribute("data-selected");
	});

	it("mounts only while selected when keepMounted is false", async () => {
		const view = await render(ComboboxIndicatorItems, { rootProps: { value: "b", open: true } });

		expect(page.getByTestId("indicator").query()).toBe(null);

		await view.rerender({ rootProps: { value: "a", open: true } });

		const indicator = page.getByTestId("indicator").element();
		expect(indicator).toHaveAttribute("data-selected");
		expect(indicator).toHaveAttribute("aria-hidden", "true");
		expect(indicator).not.toHaveAttribute("selected");

		await view.rerender({ rootProps: { value: "b", open: true } });

		expect(page.getByTestId("indicator").query()).toBe(null);

		await view.rerender({ rootProps: { value: "a", open: true } });

		expect(page.getByTestId("indicator").element()).toHaveAttribute("data-selected");
	});

	it("preserves the kept-mounted element across selection changes", async () => {
		const view = await render(ComboboxIndicatorItems, {
			rootProps: { value: "b", open: true },
			keepMounted: true,
		});
		const indicator = page.getByTestId("indicator").element();

		expect(indicator).not.toHaveAttribute("data-selected");

		await view.rerender({ rootProps: { value: "a", open: true } });

		expect(page.getByTestId("indicator").element()).toBe(indicator);
		expect(indicator).toHaveAttribute("data-selected");

		await view.rerender({ rootProps: { value: "b", open: true } });

		expect(page.getByTestId("indicator").element()).toBe(indicator);
		expect(indicator).not.toHaveAttribute("data-selected");
		await vi.waitFor(() => {
			expect(indicator).not.toHaveAttribute("data-ending-style");
		});

		await view.rerender({ rootProps: { value: "a", open: true } });

		expect(page.getByTestId("indicator").element()).toBe(indicator);
		expect(indicator).toHaveAttribute("data-selected");
	});

	it("hides the indicator when the item comparator returns undefined", async () => {
		await render(ComboboxIndicatorComparator);

		expect(page.getByTestId("selected").element()).toHaveAttribute("data-selected");
		expect(page.getByRole("option", { name: "Banana" }).element()).toHaveAttribute(
			"aria-selected",
			"false",
		);
		expect(page.getByTestId("unselected").query()).toBe(null);
	});
});
