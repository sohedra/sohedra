// Menu.Clear: does not render when the filter value is empty; clears the filter value and focuses
// the input when clicked; does nothing when disabled; ignores a click on a disabled non-native
// button; excludes Clear from the tab order and accessibility tree

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { scriptedClick } from "../../kit/kit-events.js";
import MenuFilterDropdownMenu from "./fixtures/menu-filter-dropdown-menu.svelte";
import MenuFilterPartsInPopup from "./fixtures/menu-filter-parts-in-popup.svelte";

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

describe("FilterDropdown.Clear", () => {
	it("does not render when the filter value is empty", async () => {
		await render(MenuFilterDropdownMenu, {
			inputLabel: "Filter",
			clear: "native",
		});

		expect(page.getByLabelText("Clear filter", { exact: true }).query()).toBe(null);
	});

	it("clears the filter value and focuses the input when clicked", async () => {
		const onValueChange = vi.fn();
		await render(MenuFilterDropdownMenu, {
			value: "can",
			onValueChange,
			clear: "native",
		});

		const input = page.getByRole("searchbox", { name: "Filter countries" }).element();
		await userEvent.click(page.getByLabelText("Clear filter", { exact: true }).element());

		expect(input).toHaveValue("");
		expect(input).toHaveFocus();
		expect(page.getByLabelText("Clear filter", { exact: true }).query()).toBe(null);
		expect(onValueChange).toHaveBeenLastCalledWith(
			"",
			expect.objectContaining({ reason: "clear-press" }),
		);
	});

	it("does nothing when disabled", async () => {
		await render(MenuFilterDropdownMenu, { value: "can", clear: "disabled" });

		const clear = page.getByLabelText("Clear filter", { exact: true }).element();
		expect(clear).toBeDisabled();

		// Playwright waits for a disabled element to be enabled: the click is forced.
		await userEvent.click(clear, { force: true });

		expect(page.getByRole("searchbox", { name: "Filter countries" }).element()).toHaveValue("can");
	});

	it("ignores a click on a disabled non-native button", async () => {
		const onValueChange = vi.fn();

		await render(MenuFilterDropdownMenu, {
			value: "can",
			onValueChange,
			clear: "disabled-div",
		});

		// A scripted click, as the original's: Playwright waits for an aria-disabled element to be
		// enabled, and a forced click finds this one outside the viewport.
		scriptedClick(page.getByLabelText("Clear filter", { exact: true }));

		expect(onValueChange).not.toHaveBeenCalled();
	});
});

describe("Menu filter parts conformance", () => {
	it("excludes Clear from the tab order and accessibility tree", async () => {
		await render(MenuFilterPartsInPopup, {
			clear: true,
			filterProps: { defaultValue: "query" },
		});

		const clear = page.getByLabelText("Clear filter", { exact: true }).element();
		expect(clear).toHaveAttribute("tabindex", "-1");
		expect(clear).toHaveAttribute("aria-hidden", "true");
		expect(page.getByRole("button", { name: "Clear filter" }).query()).toBe(null);
	});
});
