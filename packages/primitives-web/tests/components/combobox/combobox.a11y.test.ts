// Combobox (a11y): has no violations closed; has no violations open with an item highlighted; has
// no violations open with multiple selection; has no violations inside a Field with a label, closed
// and open; has no violations with the input inside the popup, closed and open; has no violations…

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ComboboxPage from "./fixtures/combobox-page.svelte";

async function open() {
	await userEvent.click(page.getByRole("combobox", { name: "Produce" }));
	await expect.element(page.getByRole("listbox")).toBeVisible();
}

describe("Combobox axe", () => {
	it("has no violations closed", async () => {
		await render(ComboboxPage);
		await expect.element(page.getByRole("combobox", { name: "Produce" })).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open with an item highlighted", async () => {
		await render(ComboboxPage);
		await open();
		await userEvent.keyboard("{ArrowDown}");
		await expect
			.element(page.getByRole("option", { name: "Cherry" }))
			.toHaveAttribute("data-highlighted");
		await expectNoAxeViolations();
	});

	it("has no violations open with multiple selection", async () => {
		await render(ComboboxPage, { multiple: true });
		await open();
		await expect
			.element(page.getByRole("option", { name: "Carrot" }))
			.toHaveAttribute("aria-selected", "true");
		await expectNoAxeViolations();
	});

	it("has no violations inside a Field with a label, closed and open", async () => {
		await render(ComboboxPage, { field: true });
		await expect.element(page.getByRole("combobox", { name: "Produce" })).toBeVisible();
		await expectNoAxeViolations();
		await open();
		await expectNoAxeViolations();
	});

	it("has no violations with the input inside the popup, closed and open", async () => {
		await render(ComboboxPage, { inputInside: true });
		await expect.element(page.getByRole("combobox", { name: "Produce" })).toBeVisible();
		await expectNoAxeViolations();
		await open();
		await expect.element(page.getByRole("combobox", { name: "Search produce" })).toHaveFocus();
		await expectNoAxeViolations();
	});

	it("has no violations with no matches", async () => {
		await render(ComboboxPage);
		await open();
		await userEvent.keyboard("zz");
		await expect.element(page.getByText("No produce found.")).toBeVisible();
		await expectNoAxeViolations();
	});
});
