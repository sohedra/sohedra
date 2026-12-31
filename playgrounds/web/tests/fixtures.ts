// What every spec shares: `open()`, which waits for hydration, the console's warnings and errors,
// sets as autofill makes them, and axe.

import AxeBuilder from "@axe-core/playwright";
import { type Locator, type Page, test as base } from "@playwright/test";

export { expect } from "@playwright/test";

/** Loads a route and waits until the page is hydrated, so the components handle events. */
export async function open(page: Page, path: string): Promise<void> {
	await page.goto(path);
	await page.locator("html[data-hydrated]").waitFor({ state: "attached" });
}

export const test = base.extend<{ consoleProblems: string[] }>({
	/**
	 * Every console warning and error, and every uncaught error, the page logged. Automatic, so it
	 * listens before a `beforeEach` loads the page.
	 */
	consoleProblems: [
		async ({ page }, use) => {
			const problems: string[] = [];
			page.on("console", (message) => {
				if (message.type() === "warning" || message.type() === "error") {
					problems.push(message.text());
				}
			});
			page.on("pageerror", (error) => problems.push(error.message));
			await use(problems);
		},
		{ auto: true },
	],
});

/**
 * Sets a native input as autofill or a script does, its `value` or `checked` property, then sends
 * `input` and `change`, which no user input can make for a hidden input.
 */
export async function setLikeAutofill(
	input: Locator,
	to: { value: string } | { checked: boolean },
): Promise<void> {
	await input.evaluate((element: HTMLInputElement, next) => {
		if ("value" in next) {
			element.value = next.value;
		} else {
			element.checked = next.checked;
		}
		element.dispatchEvent(new Event("input", { bubbles: true }));
		element.dispatchEvent(new Event("change", { bubbles: true }));
	}, to);
}

/**
 * What axe finds on the page: WCAG 2.0 and 2.1 at levels A and AA and axe's best practices, as the
 * primitives' own tests run it. `region` is off: a popup's portal appends to `body`, outside `main`.
 */
export async function axe(page: Page) {
	const results = await new AxeBuilder({ page })
		.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
		.disableRules(["region"])
		.analyze();
	return results.violations
		.map((violation) => ({
			...violation,
			// On WebKit a popup's focus guards are unnamed `role="button"` spans, so VoiceOver's cursor
			// fires `focus` on them; the primitives' own tests accept the same finding.
			nodes: violation.nodes.filter(
				(node) =>
					violation.id !== "aria-command-name" || !node.html.includes("data-sohedra-focus-guard"),
			),
		}))
		.filter((violation) => violation.nodes.length > 0);
}

/** The key that moves focus to the next control: WebKit's Tab skips links and buttons. */
export function nextKey(browserName: string): string {
	return browserName === "webkit" ? "Alt+Tab" : "Tab";
}
