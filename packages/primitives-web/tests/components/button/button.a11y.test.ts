// Button for assistive technology: the accessibility tree of a page with each of its forms, and the
// axe checks.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import ButtonPage from "./fixtures/button-page.svelte";

describe("Button accessibility tree", () => {
	it("shows each button with its name, and the disabled ones as disabled", async () => {
		const screen = await render(ButtonPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- button "Save"
			- button "Disabled" [disabled]
			- button "Focusable when disabled" [disabled]
			- button "Not native"
			- button "Not native, disabled" [disabled]
		`);
	});
});

describe("Button axe", () => {
	it("has no violations in each of its forms", async () => {
		const screen = await render(ButtonPage);
		await expect
			.element(screen.getByRole("button", { name: "Not native, disabled" }))
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
