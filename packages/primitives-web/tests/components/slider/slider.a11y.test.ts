// The accessibility tree of Slider on a page, in each state a user meets it in, and the axe checks
// for each state: one thumb, a range, disabled and vertical.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import SliderPage from "./fixtures/slider-page.svelte";

describe("Slider accessibility tree", () => {
	it("shows the thumb named by the label, with its value", async () => {
		const screen = await render(SliderPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Volume":
			  - text: Volume
			  - status: "40"
			  - slider "Volume": "40"
		`);
	});

	it("shows a range's thumbs by their own names, with their values", async () => {
		const screen = await render(SliderPage, { range: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Volume":
			  - text: Volume
			  - status: 20 – 60
			  - slider "Minimum": "20"
			  - slider "Maximum": "60"
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(SliderPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Volume":
			  - text: Volume
			  - status: "40"
			  - slider "Volume" [disabled]: "40"
		`);
	});

	it("shows the vertical orientation", async () => {
		const screen = await render(SliderPage, { orientation: "vertical" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- group "Volume":
			  - text: Volume
			  - status: "40"
			  - slider "Volume": "40"
		`);
	});
});

describe("Slider axe", () => {
	it.each([
		["with one thumb", {}],
		["with a range", { range: true }],
		["disabled", { disabled: true }],
		["vertical", { orientation: "vertical" as const }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(SliderPage, props);
		await expect.element(screen.getByRole("slider").first()).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
