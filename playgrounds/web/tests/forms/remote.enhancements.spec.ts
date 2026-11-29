// The remote signup form with JavaScript off: what the server's HTML gives the browser, what a
// native submit posts, and the server's errors on the page it returns.

import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures.js";
import { signupForm } from "./signup-form.js";

test.use({ javaScriptEnabled: false });

/** The page's inputs whose name starts with `field` and SvelteKit's separator. */
function inputs(page: Page, field: string) {
	return page.locator(`input[name^="${field}/"]`);
}

/** The posted form's fields, without the form id SvelteKit appends to each name. */
function fieldsOf(body: string): [string, string][] {
	return [...new URLSearchParams(body)].map(([name, value]) => [name.split("/")[0]!, value]);
}

test.describe("the server's HTML", () => {
	test("names every input and gives its value and native constraints", async ({ page }) => {
		await page.goto("/forms/remote");
		await expect(inputs(page, "name")).toHaveAttribute("required", "");
		await expect(inputs(page, "name")).toHaveAttribute("minlength", "3");
		await expect(inputs(page, "name")).toHaveValue("");
		await expect(inputs(page, "email")).toHaveAttribute("type", "email");
		await expect(inputs(page, "email")).toHaveAttribute("required", "");
		await expect(inputs(page, "plan")).toHaveAttribute("required", "");
		await expect(inputs(page, "plan")).toHaveValue("");
		await expect(inputs(page, "b:terms")).toHaveAttribute("type", "checkbox");
		await expect(inputs(page, "b:terms")).toHaveAttribute("required", "");
		await expect(inputs(page, "b:terms")).not.toBeChecked();
		await expect(inputs(page, "contact")).toHaveCount(2);
		await expect(inputs(page, "contact").first()).toHaveValue("email");
		await expect(inputs(page, "contact").first()).toBeChecked();
		await expect(inputs(page, "contact").last()).toHaveValue("phone");
		await expect(inputs(page, "b:newsletter")).not.toBeChecked();
	});

	test("gives every control its role and accessible name", async ({ page }) => {
		await page.goto("/forms/remote");
		const form = signupForm(page);
		for (const control of [
			form.name,
			form.email,
			form.plan,
			form.terms,
			form.byEmail,
			form.byPhone,
			form.newsletter,
		]) {
			await expect(control).toBeVisible();
		}
		await expect(form.byEmail).toBeChecked();
	});

	// Bug: the server renders no aria-labelledby from Fieldset.Legend, so the radio group is unnamed until hydration.
	test.fail("names the radio group by its legend", async ({ page }) => {
		await page.goto("/forms/remote");
		await expect(signupForm(page).contact).toBeVisible();
	});
});

test.describe("a native submit", () => {
	test("posts each field's name and value, as the browser builds them", async ({ page }) => {
		await page.goto("/forms/remote");
		const form = signupForm(page);
		await form.name.fill("Ada Lovelace");
		await form.email.fill("ada@example.com");
		const request = page.waitForRequest((sent) => sent.method() === "POST");
		await form.submit.click();
		expect(fieldsOf((await request).postData() ?? "")).toEqual([
			["name", "Ada Lovelace"],
			["email", "ada@example.com"],
			["plan", ""],
			["contact", "email"],
		]);
	});

	test("reaches the server past the browser's constraints, which the server checks", async ({
		page,
	}) => {
		await page.goto("/forms/remote");
		await signupForm(page).submit.click();
		await expect(signupForm(page).error("name")).toHaveText("Enter your name.");
	});
});

test.describe("the returned page", () => {
	test("shows each invalid field's error and keeps what the user typed", async ({ page }) => {
		await page.goto("/forms/remote");
		const form = signupForm(page);
		await form.name.fill("Al");
		await form.email.fill("ada@example.com");
		await form.submit.click();
		await expect(form.error("name")).toHaveText("Use at least 3 characters.");
		await expect(form.error("plan")).toHaveText("Choose a plan.");
		await expect(form.error("terms")).toHaveText("Accept the terms to continue.");
		await expect(form.error("email")).toHaveCount(0);
		await expect(form.name).toHaveValue("Al");
		await expect(form.email).toHaveValue("ada@example.com");
	});

	test("marks each invalid control invalid", async ({ page }) => {
		await page.goto("/forms/remote");
		const form = signupForm(page);
		await form.submit.click();
		await expect(form.error("name")).toBeVisible();
		for (const control of [form.name, form.email, form.plan, form.terms]) {
			await expect(control).toHaveAttribute("aria-invalid", "true");
			await expect(control).toHaveAttribute("data-invalid", "");
		}
		await expect(form.byEmail).not.toHaveAttribute("aria-invalid", "true");
	});
});
