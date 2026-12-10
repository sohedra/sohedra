// Separator for assistive technology: its role and orientation, the accessibility tree of a page
// with both orientations, and the axe checks.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import SeparatorDemo from "./fixtures/separator-demo.svelte";
import SeparatorPage from "./fixtures/separator-page.svelte";

describe("Separator", () => {
	it("renders a div with the `separator` role", async () => {
		const screen = await render(SeparatorDemo);
		await expect.element(screen.getByRole("separator")).toBeVisible();
	});

	describe("prop: orientation", () => {
		it.each([{ orientation: "horizontal" }, { orientation: "vertical" }] as const)(
			'sets aria-orientation="$orientation"',
			async ({ orientation }) => {
				const screen = await render(SeparatorDemo, { orientation });

				await expect
					.element(screen.getByRole("separator"))
					.toHaveAttribute("aria-orientation", orientation);
			},
		);
	});
});

describe("Separator accessibility tree", () => {
	it("shows a separator between the content, in each orientation", async () => {
		const screen = await render(SeparatorPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- paragraph: Above
			- separator
			- paragraph: Below
			- text: Left
			- separator
			- text: Right
		`);
	});
});

describe("Separator axe", () => {
	it("has no violations in either orientation", async () => {
		const screen = await render(SeparatorPage);
		await expect.element(screen.getByText("Right")).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
