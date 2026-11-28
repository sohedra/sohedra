// Accessibility checks (axe-core) for Form: untouched, with server errors, and after a submit
// that fails native validation.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import FormAxe from "./fixtures/form-axe.svelte";

describe("Form axe", () => {
	it("has no violations untouched", async () => {
		const screen = await render(FormAxe);
		await expect.element(screen.getByRole("textbox", { name: "Username" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations with server errors shown", async () => {
		const screen = await render(FormAxe, {
			errors: { username: "Taken", email: ["Unknown domain", "Too long"] },
		});
		await expect.element(screen.getByText("Taken")).toBeVisible();
		await expectNoAxeViolations();
	});

	it("has no violations after a submit fails validation", async () => {
		const screen = await render(FormAxe);
		await userEvent.click(screen.getByRole("button", { name: "Sign up" }));
		await expect
			.element(screen.getByRole("textbox", { name: "Username" }))
			.toHaveAttribute("aria-invalid", "true");
		await expectNoAxeViolations();
	});
});
