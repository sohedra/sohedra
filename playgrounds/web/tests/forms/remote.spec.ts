// The signup form on a SvelteKit remote form(): what the server receives, its issues in each
// Field.Error, SvelteKit's field values following the controls both ways, and reset.

import type { Page } from "@playwright/test";

import { expect, open, test } from "../fixtures.js";
import { choosePlan, fillValid, signupForm, VALID } from "./signup-form.js";

/** What SvelteKit's `fields.value()` holds now. */
async function values(page: Page): Promise<Record<string, unknown>> {
	return JSON.parse((await page.getByTestId("values").textContent()) ?? "{}");
}

test.describe("submitting", () => {
	test("sends every control's value to the server, which reads them as typed values", async ({
		page,
	}) => {
		await open(page, "/forms/remote");
		await fillValid(page);
		await signupForm(page).submit.click();
		await expect(page.getByTestId("result")).toHaveText(JSON.stringify(VALID));
	});

	test("resets every control after a submit the server accepts", async ({ page }) => {
		await open(page, "/forms/remote");
		const form = signupForm(page);
		await fillValid(page);
		await form.submit.click();
		await expect(page.getByTestId("result")).toBeVisible();
		await expect(form.name).toHaveValue("");
		await expect(form.plan).toHaveText(/Choose a plan/);
		await expect(form.terms).not.toBeChecked();
		await expect(form.byEmail).toBeChecked();
		await expect(form.newsletter).not.toBeChecked();
	});

	test("stops a submit the browser's constraints refuse before it reaches the server", async ({
		page,
	}) => {
		let posted = false;
		page.on("request", (request) => {
			if (request.method() === "POST") {
				posted = true;
			}
		});
		await open(page, "/forms/remote");
		const form = signupForm(page);
		await form.submit.click();
		await expect(form.name).toHaveAttribute("aria-invalid", "true");
		await expect(form.error("name")).not.toBeEmpty();
		await expect(form.name).toBeFocused();
		expect(posted).toBe(false);
	});
});

test.describe("server validation", () => {
	test("shows the server's issue for a registered email in the email field", async ({ page }) => {
		await open(page, "/forms/remote");
		const form = signupForm(page);
		await fillValid(page, "taken@example.com");
		await form.submit.click();
		await expect(form.error("email")).toHaveText("This email is already registered.");
		await expect(form.email).toHaveAttribute("aria-invalid", "true");
		await expect(form.email).toHaveAttribute("data-invalid", "");
		await expect(form.email).toHaveAccessibleDescription(/This email is already registered\./);
		await expect(page.getByTestId("result")).toHaveCount(0);
	});

	test("shows each field's own issue when only the server validates", async ({ page }) => {
		await open(page, "/forms/remote?validate=server");
		const form = signupForm(page);
		await form.name.fill("Al");
		await form.submit.click();
		await expect(form.error("name")).toHaveText("Use at least 3 characters.");
		await expect(form.error("email")).toHaveText("Enter your email.");
		await expect(form.error("plan")).toHaveText("Choose a plan.");
		await expect(form.error("terms")).toHaveText("Accept the terms to continue.");
		await expect(form.error("contact")).toHaveCount(0);
	});

	test("marks each control the server refused invalid, and names its issue", async ({ page }) => {
		await open(page, "/forms/remote?validate=server");
		const form = signupForm(page);
		await form.submit.click();
		await expect(form.error("name")).toHaveText("Enter your name.");
		for (const [control, message] of [
			[form.name, "Enter your name."],
			[form.email, "Enter your email."],
			[form.plan, "Choose a plan."],
			[form.terms, "Accept the terms to continue."],
		] as const) {
			await expect(control).toHaveAttribute("aria-invalid", "true");
			await expect(control).toHaveAttribute("data-invalid", "");
			await expect(control).toHaveAccessibleDescription(new RegExp(message));
		}
	});

	test("clears a field's server issue once the user changes it", async ({ page }) => {
		await open(page, "/forms/remote?validate=server");
		const form = signupForm(page);
		await form.submit.click();
		await expect(form.error("plan")).toHaveText("Choose a plan.");
		await choosePlan(page, "Starter");
		await expect(form.error("plan")).toHaveCount(0);
		await expect(form.plan).not.toHaveAttribute("aria-invalid", "true");
	});
});

test.describe("field values", () => {
	test("follow each control the user changes", async ({ page }) => {
		await open(page, "/forms/remote");
		await fillValid(page);
		await expect.poll(() => values(page)).toMatchObject(VALID);
	});

	test("reach every control when the app sets them", async ({ page }) => {
		await open(page, "/forms/remote");
		const form = signupForm(page);
		await page.getByRole("button", { name: "Fill in a sample" }).click();
		await expect(form.name).toHaveValue("Grace Hopper");
		await expect(form.email).toHaveValue("grace@example.com");
		await expect(form.plan).toHaveText(/Enterprise/);
		await expect(form.terms).toBeChecked();
		await expect(form.byPhone).toBeChecked();
		await expect(form.newsletter).toBeChecked();
	});

	test("submit what the app set", async ({ page }) => {
		await open(page, "/forms/remote");
		await page.getByRole("button", { name: "Fill in a sample" }).click();
		await signupForm(page).submit.click();
		await expect(page.getByTestId("result")).toHaveText(
			JSON.stringify({
				name: "Grace Hopper",
				email: "grace@example.com",
				plan: "enterprise",
				terms: true,
				contact: "phone",
				newsletter: true,
			}),
		);
	});
});

test.describe("reset", () => {
	test("restores every control's default", async ({ page }) => {
		await open(page, "/forms/remote");
		const form = signupForm(page);
		await fillValid(page);
		await form.reset.click();
		await expect(form.name).toHaveValue("");
		await expect(form.email).toHaveValue("");
		await expect(form.plan).toHaveText(/Choose a plan/);
		await expect(form.terms).not.toBeChecked();
		await expect(form.byEmail).toBeChecked();
		await expect(form.newsletter).not.toBeChecked();
	});

	test("leaves SvelteKit's values at the defaults", async ({ page }) => {
		await open(page, "/forms/remote");
		await fillValid(page);
		await signupForm(page).reset.click();
		await expect
			.poll(async () => {
				const { name, email, plan, terms, contact, newsletter } = await values(page);
				return {
					name,
					email,
					plan: plan || null,
					terms: !!terms,
					contact,
					newsletter: !!newsletter,
				};
			})
			.toEqual({
				name: "",
				email: "",
				plan: null,
				terms: false,
				contact: "email",
				newsletter: false,
			});
	});
});
