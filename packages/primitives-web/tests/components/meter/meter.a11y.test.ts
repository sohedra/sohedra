// The accessibility tree of a meter on a page with every part, empty, part-way and full, and the
// axe checks in each.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import MeterPage from "./fixtures/meter-page.svelte";

describe("Meter accessibility tree", () => {
	// The tree shows the visually hidden "x" the root renders so that NVDA reads the label.
	it.each([0, 40, 100])("shows the meter named by its label at %i", async (value) => {
		const screen = await render(MeterPage, { value });
		await expect.element(screen.getByRole("meter", { name: "Storage used" })).toBeInTheDocument();
		await expect
			.element(screen.locator)
			.toMatchAriaInlineSnapshot(`- meter "Storage used": Storage used x`);
	});
});

describe("Meter axe", () => {
	it.each([0, 40, 100])("has no violations at %i", async (value) => {
		const screen = await render(MeterPage, { value });
		await expect.element(screen.getByRole("meter", { name: "Storage used" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
