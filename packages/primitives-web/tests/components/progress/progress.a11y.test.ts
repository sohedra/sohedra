// The accessibility tree of a progress bar on a page with every part, indeterminate, progressing
// and complete, and the axe checks in each.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ProgressPage from "./fixtures/progress-page.svelte";

describe("Progress accessibility tree", () => {
	// The tree shows the visually hidden "x" the root renders so that NVDA reads the label.
	it.each([
		["indeterminate", null],
		["progressing", 40],
		["complete", 100],
	])("shows the progress bar named by its label while %s", async (_name, value) => {
		const screen = await render(ProgressPage, { value });
		await expect
			.element(screen.getByRole("progressbar", { name: "Uploading" }))
			.toBeInTheDocument();
		await expect
			.element(screen.locator)
			.toMatchAriaInlineSnapshot(`- progressbar "Uploading": Uploading x`);
	});
});

describe("Progress axe", () => {
	it.each([
		["indeterminate", null],
		["progressing", 40],
		["complete", 100],
	])("has no violations %s", async (_name, value) => {
		const screen = await render(ProgressPage, { value });
		await expect
			.element(screen.getByRole("progressbar", { name: "Uploading" }))
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
