// Autocomplete (a11y): no axe violations closed, open with a highlighted suggestion, with inline
// completion, and with no matches.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import AutocompletePage from "./fixtures/autocomplete-page.svelte";

const input = () => page.getByRole("combobox", { name: "Produce" });

describe("Autocomplete axe", () => {
	it("has no violations closed", async () => {
		await render(AutocompletePage);
		await expect.element(input()).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations open with a suggestion highlighted", async () => {
		await render(AutocompletePage);
		await userEvent.type(input(), "a");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{ArrowDown}");
		await expect
			.element(page.getByRole("option", { name: "Apple" }))
			.toHaveAttribute("data-highlighted");
		await expectNoAxeViolations();
	});

	it("has no violations with an inline completion", async () => {
		await render(AutocompletePage, { mode: "both" });
		await userEvent.type(input(), "ch");
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(input()).toHaveValue("Cherry");
		await expectNoAxeViolations();
	});

	it("has no violations with no matches", async () => {
		await render(AutocompletePage);
		await userEvent.type(input(), "zz");
		await expect.element(page.getByText("No produce found.")).toBeVisible();
		await expectNoAxeViolations();
	});
});
