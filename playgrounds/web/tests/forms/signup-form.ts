// The signup form every form route renders, as a user finds it: its controls by role and name, and
// the steps that fill it in.

import type { Locator, Page } from "@playwright/test";

/** The signup form's controls, found by role and accessible name. */
export function signupForm(page: Page) {
	return {
		name: page.getByRole("textbox", { name: "Name" }),
		email: page.getByRole("textbox", { name: "Email" }),
		plan: page.getByRole("combobox", { name: "Plan" }),
		terms: page.getByRole("checkbox", { name: "I accept the terms" }),
		contact: page.getByRole("radiogroup", { name: "Contact me by" }),
		byEmail: page.getByRole("radio", { name: "Email" }),
		byPhone: page.getByRole("radio", { name: "Phone" }),
		newsletter: page.getByRole("switch", { name: "Send me the newsletter" }),
		submit: page.getByRole("button", { name: "Sign up" }),
		reset: page.getByRole("button", { name: "Reset" }),
		/** The Field.Error of a field, by its test id. */
		error: (field: string): Locator => page.getByTestId(`${field}-error`),
	};
}

/** What a valid signup submits. */
export const VALID = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	plan: "team",
	terms: true,
	contact: "phone",
	newsletter: true,
} as const;

/** Picks a plan with the pointer: opens the select, then presses the option. */
export async function choosePlan(page: Page, label: string): Promise<void> {
	await signupForm(page).plan.click();
	await page.getByRole("option", { name: label }).click();
}

/** Fills in every field with the pointer and the keyboard, as `VALID` holds them. */
export async function fillValid(page: Page, email: string = VALID.email): Promise<void> {
	const form = signupForm(page);
	await form.name.fill(VALID.name);
	await form.email.fill(email);
	await choosePlan(page, "Team");
	await form.terms.click();
	await form.byPhone.click();
	await form.newsletter.click();
}
