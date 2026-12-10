// The settings page as a whole: changed and saved with the keyboard alone, its accessibility tree,
// axe, a clean console through hydration, autofill reaching every control, and discarding changes.

import type { Page } from "@playwright/test";

import { axe, expect, nextKey, open, setLikeAutofill, test } from "../fixtures.js";

function settingsPage(page: Page) {
	const form = page.getByRole("form", { name: "Settings" });
	return {
		form,
		displayName: form.getByRole("textbox", { name: "Display name" }),
		emailSwitch: form.getByRole("switch", { name: "Email notifications" }),
		pushSwitch: form.getByRole("switch", { name: "Push notifications" }),
		allActivity: form.getByRole("checkbox", { name: "All activity" }),
		comments: form.getByRole("checkbox", { name: "Comments" }),
		followers: form.getByRole("checkbox", { name: "New followers" }),
		language: form.getByRole("combobox", { name: "Language" }),
		weekStart: form.getByRole("combobox", { name: "Week starts on" }),
		dark: form.getByRole("radio", { name: "Dark" }),
		system: form.getByRole("radio", { name: "System" }),
		save: form.getByRole("button", { name: "Save" }),
		discard: form.getByRole("button", { name: "Discard changes" }),
		result: page.getByTestId("result"),
	};
}

/** What the Form hands the app for the saved settings, unchanged. */
const SAVED = {
	displayName: "Ada",
	email: true,
	push: false,
	digest: true,
	activity: ["mentions"],
	language: "en",
	weekStart: "monday",
	theme: "system",
};

test.beforeEach(async ({ page }) => {
	await open(page, "/apps/settings");
});

test("saves the settings as they load", async ({ page }) => {
	await settingsPage(page).save.click();
	await expect(settingsPage(page).result).toHaveText(JSON.stringify(SAVED));
});

test("changes and saves every setting with the keyboard alone", async ({ page, browserName }) => {
	const tab = nextKey(browserName);
	const { keyboard } = page;
	const settings = settingsPage(page);
	// The page's first stop is the header's link, the second the first field.
	await keyboard.press(tab);
	await keyboard.press(tab);
	await expect(settings.displayName).toBeFocused();
	await keyboard.press("ControlOrMeta+a");
	await keyboard.type("Grace");
	await keyboard.press(tab);
	await expect(settings.emailSwitch).toBeFocused();
	await keyboard.press("Space");
	await keyboard.press(tab);
	await keyboard.press("Space");
	await keyboard.press(tab);
	await keyboard.press(tab);
	await expect(settings.allActivity).toBeFocused();
	await keyboard.press("Space");
	await expect(settings.followers).toBeChecked();
	await keyboard.press(tab);
	await keyboard.press(tab);
	await expect(settings.comments).toBeFocused();
	await keyboard.press("Space");
	await expect(settings.allActivity).toHaveAttribute("aria-checked", "mixed");
	await keyboard.press(tab);
	await keyboard.press(tab);
	await expect(settings.language).toBeFocused();
	await keyboard.press("Enter");
	await expect(page.getByRole("option", { name: "English" })).toBeFocused();
	await keyboard.press("ArrowDown");
	await keyboard.press("Enter");
	await expect(settings.language).toHaveText(/Deutsch/);
	await keyboard.press(tab);
	await expect(settings.weekStart).toBeFocused();
	await keyboard.press("ArrowDown");
	await expect(page.getByRole("option", { name: "Monday" })).toBeFocused();
	await keyboard.press("ArrowDown");
	await keyboard.press("Enter");
	await expect(settings.weekStart).toHaveText(/Sunday/);
	await keyboard.press(tab);
	await expect(settings.system).toBeFocused();
	await keyboard.press("ArrowUp");
	await expect(settings.dark).toBeChecked();
	await keyboard.press(tab);
	await expect(settings.save).toBeFocused();
	await keyboard.press("Enter");
	await expect(settings.result).toHaveText(
		JSON.stringify({
			displayName: "Grace",
			email: false,
			push: true,
			digest: true,
			activity: ["mentions", "followers"],
			language: "de",
			weekStart: "sunday",
			theme: "dark",
		}),
	);
});

test("gives every control its role, name and state in the accessibility tree", async ({ page }) => {
	await expect(settingsPage(page).form).toMatchAriaSnapshot(`
		- form "Settings":
		  - textbox "Display name": Ada
		  - group "Notifications":
		    - switch "Email notifications" [checked]
		    - switch "Push notifications"
		    - switch "Weekly digest" [checked]
		  - group "Notify me about":
		    - checkbox "All activity" [checked=mixed]
		    - checkbox "Mentions" [checked]
		    - checkbox "Comments"
		    - checkbox "New followers"
		  - group "Region":
		    - combobox "Language": English
		    - combobox "Week starts on": Monday
		  - radiogroup "Theme":
		    - radio "Light"
		    - radio "Dark"
		    - radio "System" [checked]
		  - button "Save"
		  - button "Discard changes"
	`);
	await expect(settingsPage(page).displayName).toHaveAccessibleDescription(
		"Shown on your profile.",
	);
});

test.describe("axe", () => {
	test("finds nothing on the page as it loads", async ({ page }) => {
		expect(await axe(page)).toEqual([]);
	});

	test("finds nothing with the language list open", async ({ page }) => {
		await settingsPage(page).language.click();
		await expect(page.getByRole("listbox")).toBeVisible();
		expect(await axe(page)).toEqual([]);
	});
});

test("logs no warning or error from server rendering through hydration and use", async ({
	page,
	consoleProblems,
}) => {
	const settings = settingsPage(page);
	await settings.pushSwitch.click();
	await settings.allActivity.click();
	await settings.weekStart.click();
	await page.getByRole("option", { name: "Sunday" }).click();
	await settings.dark.click();
	await settings.save.click();
	await expect(settings.result).toBeVisible();
	expect(consoleProblems).toEqual([]);
});

test("takes autofill and script sets on each control's native input", async ({ page }) => {
	const settings = settingsPage(page);
	await setLikeAutofill(page.locator('input[name="displayName"]'), { value: "Grace" });
	await setLikeAutofill(page.locator('input[name="email"]'), { checked: false });
	await setLikeAutofill(page.locator('input[name="push"]'), { checked: true });
	// A grouped checkbox's input holds its value only while checked, so the inputs go by order.
	await setLikeAutofill(page.locator('input[name="activity"]').nth(2), { checked: true });
	await setLikeAutofill(page.locator('input[name="language"]'), { value: "fr" });
	await setLikeAutofill(page.locator('input[name="theme"][value="light"]'), { checked: true });
	await expect(settings.displayName).toHaveValue("Grace");
	await expect(settings.emailSwitch).not.toBeChecked();
	await expect(settings.pushSwitch).toBeChecked();
	await expect(settings.followers).toBeChecked();
	await expect(settings.language).toHaveText(/Français/);
	await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();
	await settings.save.click();
	await expect(settings.result).toHaveText(
		JSON.stringify({
			...SAVED,
			displayName: "Grace",
			email: false,
			push: true,
			activity: ["mentions", "followers"],
			language: "fr",
			theme: "light",
		}),
	);
});

test("discards every change with the form's reset", async ({ page }) => {
	const settings = settingsPage(page);
	await settings.displayName.fill("Grace");
	await settings.pushSwitch.click();
	await settings.allActivity.click();
	await settings.language.click();
	await page.getByRole("option", { name: "Français" }).click();
	await settings.dark.click();
	await settings.discard.click();
	await expect(settings.displayName).toHaveValue("Ada");
	await expect(settings.pushSwitch).not.toBeChecked();
	await expect(settings.allActivity).toHaveAttribute("aria-checked", "mixed");
	await expect(settings.language).toHaveText(/English/);
	await expect(settings.system).toBeChecked();
	await settings.save.click();
	await expect(settings.result).toHaveText(JSON.stringify(SAVED));
});
