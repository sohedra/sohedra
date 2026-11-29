// A Select with only a name in a SvelteKit remote form, through a native form reset.

import { expect, open, test } from "../fixtures.js";

test("a reset leaves SvelteKit with the Select's default, as a native select's would", async ({
	page,
	browserName,
}) => {
	// Bug: Select's hidden input keeps the old value a task past a reset, and no event says it changed.
	test.fail(browserName === "chromium", "Chromium reads the form before Select resets its input");
	await open(page, "/repro/select-reset");
	await page.getByRole("combobox", { name: "Plan" }).click();
	await page.getByRole("option", { name: "Team" }).click();
	await expect(page.getByTestId("values")).toHaveText(JSON.stringify({ plan: "team" }));
	await page.getByRole("button", { name: "Reset" }).click();
	await expect(page.getByRole("combobox", { name: "Plan" })).toHaveText(/Choose a plan/);
	await expect(page.getByTestId("values")).toHaveText(JSON.stringify({ plan: "" }));
});
