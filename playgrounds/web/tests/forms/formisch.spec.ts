// The signup form on Formisch: values bound both ways, the schema's messages shown through
// Field, dirty and touched on the Field's parts, reset, and what a submit hands the app.

import type { Page } from "@playwright/test";

import { expect, open, test } from "../fixtures.js";
import { fillValid, signupForm, VALID } from "./signup-form.js";

/** What Formisch's input holds now. */
async function values(page: Page): Promise<Record<string, unknown>> {
	return JSON.parse((await page.getByTestId("values").textContent()) ?? "{}");
}

test.beforeEach(async ({ page }) => {
	await open(page, "/forms/formisch");
});

test.describe("values", () => {
	test("follow each control the user changes", async ({ page }) => {
		await fillValid(page);
		await expect.poll(() => values(page)).toEqual(VALID);
	});

	test("reach every control when the app sets them", async ({ page }) => {
		const form = signupForm(page);
		await page.getByRole("button", { name: "Fill in a sample" }).click();
		await expect(form.name).toHaveValue("Grace Hopper");
		await expect(form.email).toHaveValue("grace@example.com");
		await expect(form.plan).toHaveText(/Enterprise/);
		await expect(form.terms).toBeChecked();
		await expect(form.byPhone).toBeChecked();
		await expect(form.newsletter).toBeChecked();
	});

	test("reach the app when the form is submitted", async ({ page }) => {
		await fillValid(page);
		await signupForm(page).submit.click();
		await expect(page.getByTestId("result")).toHaveText(JSON.stringify(VALID));
	});
});

test.describe("validation", () => {
	test("shows each field's message through Field after a submit", async ({ page }) => {
		const form = signupForm(page);
		await form.submit.click();
		for (const [field, control, message] of [
			["name", form.name, "Enter your name."],
			["email", form.email, "Enter your email."],
			["plan", form.plan, "Choose a plan."],
			["terms", form.terms, "Accept the terms to continue."],
		] as const) {
			await expect(form.error(field)).toHaveText(message);
			await expect(control).toHaveAttribute("aria-invalid", "true");
			await expect(control).toHaveAttribute("data-invalid", "");
			await expect(control).toHaveAccessibleDescription(new RegExp(message));
		}
		await expect(page.getByTestId("result")).toHaveCount(0);
	});

	test("focuses the first invalid field, found through the element props it spread", async ({
		page,
	}) => {
		const form = signupForm(page);
		await form.email.fill("ada@example.com");
		await form.submit.click();
		await expect(form.name).toBeFocused();
	});

	test("shows no message before the first submit", async ({ page }) => {
		const form = signupForm(page);
		await form.name.fill("Al");
		await form.name.press("Tab");
		await expect(form.name).toHaveAttribute("data-touched", "");
		await expect(form.error("name")).toHaveCount(0);
		await expect(form.name).not.toHaveAttribute("aria-invalid", "true");
	});

	test("clears a field's message once its value is valid", async ({ page }) => {
		const form = signupForm(page);
		await form.submit.click();
		await expect(form.error("name")).toHaveText("Enter your name.");
		await form.name.fill("Ada");
		await expect(form.error("name")).toHaveCount(0);
		await expect(form.name).not.toHaveAttribute("aria-invalid", "true");
		await form.terms.click();
		await expect(form.error("terms")).toHaveCount(0);
		await expect(form.terms).not.toHaveAttribute("aria-invalid", "true");
	});
});

test.describe("dirty and touched", () => {
	test("reach the control once the user changes it and leaves it", async ({ page }) => {
		const form = signupForm(page);
		await expect(form.name).not.toHaveAttribute("data-dirty");
		await expect(form.name).not.toHaveAttribute("data-touched");
		await form.name.fill("Ada");
		await expect(form.name).toHaveAttribute("data-dirty", "");
		await form.name.press("Tab");
		await expect(form.name).toHaveAttribute("data-touched", "");
		await expect(form.email).not.toHaveAttribute("data-dirty");
	});

	test("reach a Select, a checkbox and a switch", async ({ page }) => {
		const form = signupForm(page);
		await fillValid(page);
		await expect(form.plan).toHaveAttribute("data-dirty", "");
		await expect(form.terms).toHaveAttribute("data-dirty", "");
		await expect(form.newsletter).toHaveAttribute("data-dirty", "");
	});
});

test.describe("reset", () => {
	test("restores every control and clears dirty, touched and messages", async ({ page }) => {
		const form = signupForm(page);
		await form.submit.click();
		await fillValid(page);
		await page.getByRole("button", { name: "Reset" }).click();
		await expect
			.poll(() => values(page))
			.toEqual({
				name: "",
				email: "",
				terms: false,
				contact: "email",
				newsletter: false,
			});
		await expect(form.name).toHaveValue("");
		await expect(form.email).toHaveValue("");
		await expect(form.plan).toHaveText(/Choose a plan/);
		await expect(form.terms).not.toBeChecked();
		await expect(form.byEmail).toBeChecked();
		await expect(form.newsletter).not.toBeChecked();
		await expect(form.name).not.toHaveAttribute("data-dirty");
		await expect(form.name).not.toHaveAttribute("data-touched");
		await expect(form.error("name")).toHaveCount(0);
	});
});
