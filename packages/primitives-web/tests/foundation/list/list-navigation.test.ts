// The list's focus through a Select: focus follows the highlight from the moment the list opens,
// leaves the items alone when the value changes from elsewhere, and a focused trigger clears the
// highlight.

import testingUserEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ListSelectReference from "./fixtures/list-select-reference.svelte";

describe("useListNavigation", () => {
	it("focuses the highlighted item over the popup's first button, and keeps it on a value change", async () => {
		await render(ListSelectReference);

		await userEvent.tab();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(page.getByRole("option", { name: "Apple" })).toHaveFocus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.poll(() => document.activeElement).toHaveRole("option");
		await expect.element(page.getByRole("option", { name: "Blueberry" })).toHaveFocus();

		const reference = page.getByRole("button", { name: "Pick Blueberry" });
		// Simulated: WebKit's real click never focuses a button, and focus on it is the case.
		await testingUserEvent.click(reference.element());
		await expect
			.element(page.getByRole("option", { name: "Blueberry" }))
			.toHaveAttribute("aria-selected", "true");

		await expect.element(reference).toHaveFocus();
	});

	it("clears the highlight when the open list's trigger receives focus", async () => {
		await render(ListSelectReference);
		await userEvent.tab();
		await userEvent.keyboard("{ArrowDown}");
		const apple = page.getByRole("option", { name: "Apple" });
		await expect.element(apple).toHaveFocus();

		// A script's focus: a press on the open trigger closes the list, and Tab leaves it.
		(page.getByRole("combobox").element() as HTMLElement).focus();

		await expect.element(apple).not.toHaveAttribute("data-highlighted");
	});
});
