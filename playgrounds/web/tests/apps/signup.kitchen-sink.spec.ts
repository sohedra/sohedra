// The signup page as a whole: filled with the keyboard alone, its accessibility tree, axe, a clean
// console through hydration, and autofill reaching every control.

import type { Page } from "@playwright/test";

import { axe, expect, nextKey, open, setLikeAutofill, test } from "../fixtures.js";

function signupPage(page: Page) {
	const form = page.getByRole("form", { name: "Create your account" });
	return {
		form,
		fullName: form.getByRole("textbox", { name: "Full name" }),
		email: form.getByRole("textbox", { name: "Email" }),
		password: form.getByRole("textbox", { name: "Password" }),
		country: form.getByRole("combobox", { name: "Country" }),
		business: form.getByRole("radio", { name: "Business" }),
		design: form.getByRole("checkbox", { name: "Design" }),
		updates: form.getByRole("switch", { name: "Email me product updates" }),
		terms: form.getByRole("checkbox", { name: "I agree to the terms of service" }),
		create: form.getByRole("button", { name: "Create account" }),
		result: page.getByTestId("result"),
	};
}

/** What the page's Form hands the app for a complete signup. */
const CREATED = {
	fullName: "Ada Lovelace",
	email: "ada@example.com",
	password: "analytical engine",
	country: "de",
	accountType: "business",
	interests: ["design", "product"],
	updates: true,
	terms: true,
};

test.beforeEach(async ({ page }) => {
	await open(page, "/apps/signup");
});

test("fills in and submits the whole page with the keyboard alone", async ({
	page,
	browserName,
}) => {
	const tab = nextKey(browserName);
	const { keyboard } = page;
	const signup = signupPage(page);
	// The page's first stop is the header's link, the second the first field.
	await keyboard.press(tab);
	await keyboard.press(tab);
	await expect(signup.fullName).toBeFocused();
	await keyboard.type(CREATED.fullName);
	await keyboard.press(tab);
	await keyboard.type(CREATED.email);
	await keyboard.press(tab);
	await keyboard.type(CREATED.password);
	await keyboard.press(tab);
	await expect(signup.country).toBeFocused();
	await keyboard.press("ArrowDown");
	await expect(page.getByRole("listbox")).toBeVisible();
	// The list shows a frame before its first option takes focus, as a user then sees it; a key
	// pressed in between moves from no option, so it would stop at the first.
	await expect(page.getByRole("option", { name: "United States" })).toBeFocused();
	await keyboard.press("ArrowDown");
	await expect(page.getByRole("option", { name: "Germany" })).toBeFocused();
	await keyboard.press("Enter");
	await expect(signup.country).toHaveText(/Germany/);
	await expect(signup.country).toBeFocused();
	await keyboard.press(tab);
	await expect(page.getByRole("radio", { name: "Personal" })).toBeFocused();
	await keyboard.press("ArrowDown");
	await expect(signup.business).toBeChecked();
	await keyboard.press(tab);
	await expect(signup.design).toBeFocused();
	await keyboard.press("Space");
	await keyboard.press(tab);
	await keyboard.press(tab);
	await keyboard.press("Space");
	await keyboard.press(tab);
	await expect(signup.updates).toBeFocused();
	await keyboard.press("Space");
	await keyboard.press(tab);
	await expect(signup.terms).toBeFocused();
	await keyboard.press("Space");
	await keyboard.press(tab);
	await expect(signup.create).toBeFocused();
	await keyboard.press("Enter");
	await expect(signup.result).toHaveText(JSON.stringify(CREATED));
});

test("gives every control its role and name in the accessibility tree", async ({ page }) => {
	await expect(signupPage(page).form).toMatchAriaSnapshot(`
		- form "Create your account":
		  - group "Account":
		    - textbox "Full name"
		    - textbox "Email"
		    - textbox "Password"
		  - group "Profile":
		    - combobox "Country"
		    - radiogroup "Account type":
		      - radio "Personal" [checked]
		      - radio "Business"
		    - group "Interests":
		      - checkbox "Design"
		      - checkbox "Engineering"
		      - checkbox "Product"
		    - switch "Email me product updates"
		  - checkbox "I agree to the terms of service"
		  - button "Create account"
	`);
});

test("names each control's description and error in the accessibility tree", async ({ page }) => {
	const signup = signupPage(page);
	await expect(signup.password).toHaveAccessibleDescription("At least 8 characters.");
	await signup.create.click();
	await expect(signup.fullName).toHaveAttribute("aria-invalid", "true");
	await expect(signup.fullName).not.toHaveAccessibleDescription("");
	await expect(signup.country).toHaveAttribute("aria-invalid", "true");
	await expect(signup.terms).toHaveAttribute("aria-invalid", "true");
	await expect(signup.result).toHaveCount(0);
});

test.describe("axe", () => {
	test("finds nothing on the page as it loads", async ({ page }) => {
		expect(await axe(page)).toEqual([]);
	});

	test("finds nothing once a submit has shown every error", async ({ page }) => {
		await signupPage(page).create.click();
		await expect(signupPage(page).fullName).toHaveAttribute("aria-invalid", "true");
		expect(await axe(page)).toEqual([]);
	});

	test("finds nothing with the country list open", async ({ page }) => {
		await signupPage(page).country.click();
		await expect(page.getByRole("listbox")).toBeVisible();
		expect(await axe(page)).toEqual([]);
	});
});

test("logs no warning or error from server rendering through hydration and use", async ({
	page,
	consoleProblems,
}) => {
	const signup = signupPage(page);
	await signup.fullName.fill("Ada");
	await signup.country.click();
	await page.getByRole("option", { name: "Türkiye" }).click();
	await signup.business.click();
	await signup.updates.click();
	await signup.create.click();
	await expect(signup.terms).toHaveAttribute("aria-invalid", "true");
	expect(consoleProblems).toEqual([]);
});

test("takes autofill and script sets on each control's native input", async ({ page }) => {
	const signup = signupPage(page);
	await setLikeAutofill(page.locator('input[name="fullName"]'), { value: "Ada Lovelace" });
	await setLikeAutofill(page.locator('input[name="email"]'), { value: "ada@example.com" });
	await setLikeAutofill(page.locator('input[name="password"]'), { value: "analytical engine" });
	await setLikeAutofill(page.locator('input[name="country"]'), { value: "de" });
	await setLikeAutofill(page.locator('input[name="accountType"][value="business"]'), {
		checked: true,
	});
	// A grouped checkbox's input holds its value only while checked, so the inputs go by order.
	await setLikeAutofill(page.locator('input[name="interests"]').nth(0), { checked: true });
	await setLikeAutofill(page.locator('input[name="interests"]').nth(2), { checked: true });
	await setLikeAutofill(page.locator('input[name="updates"]'), { checked: true });
	await setLikeAutofill(page.locator('input[name="terms"]'), { checked: true });
	await expect(signup.fullName).toHaveValue("Ada Lovelace");
	await expect(signup.country).toHaveText(/Germany/);
	await expect(signup.business).toBeChecked();
	await expect(signup.design).toBeChecked();
	await expect(signup.updates).toBeChecked();
	await expect(signup.terms).toBeChecked();
	await signup.create.click();
	await expect(signup.result).toHaveText(JSON.stringify(CREATED));
});
