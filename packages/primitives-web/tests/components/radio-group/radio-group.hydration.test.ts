// RadioGroup's server HTML and its hydration: the group's attributes before hydration, the
// accessibility tree before and after it, hydration without a mismatch, and the tab stop Tab
// reaches once hydrated.
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { hydrateOnPage, renderOnServer, serverHtmlOnPage } from "../../kit/kit-server.js";
import RadioGroupPage from "./fixtures/radio-group-page.svelte";

const PAGE = new URL("./fixtures/radio-group-page.svelte", import.meta.url);

describe("RadioGroup server HTML", () => {
	it("renders the group with its role, its name's reference and its state", async () => {
		const container = serverHtmlOnPage(
			await renderOnServer(PAGE, { required: true, readOnly: true, value: "small" }),
		);
		const group = container.querySelector<HTMLElement>('[role="radiogroup"]')!;

		expect(group.tagName).toBe("DIV");
		expect(group).toHaveAttribute("aria-labelledby", "size-label");
		expect(group).toHaveAttribute("aria-required", "true");
		expect(group).toHaveAttribute("aria-readonly", "true");
		expect(group).toHaveAttribute("data-required", "");
		expect(group).toHaveAttribute("data-readonly", "");
		expect(group).not.toHaveAttribute("aria-disabled");
	});

	it("renders a disabled group and its radios disabled", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, { disabled: true }));
		const group = container.querySelector<HTMLElement>('[role="radiogroup"]')!;

		expect(group).toHaveAttribute("aria-disabled", "true");
		expect(group).toHaveAttribute("data-disabled", "");
		for (const radio of container.querySelectorAll('[role="radio"]')) {
			expect(radio).toHaveAttribute("aria-disabled", "true");
		}
	});
});

describe("RadioGroup hydration", () => {
	it("hydrates without a mismatch, and names each radio once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, { value: "medium" }));
		const tree = page.elementLocator(container);
		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium" [checked]
			  - text: medium
			  - radio "large" [disabled]
			  - text: large
			- text: Pick a size.
		`);

		hydrateOnPage(container, RadioGroupPage, { value: "medium" });

		await expect.element(tree).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small"
			  - text: small
			  - radio "medium" [checked]
			  - text: medium
			  - radio "large" [disabled]
			  - text: large
			- text: Pick a size.
		`);
	});

	it("keeps the checked radio as the tab stop Tab reaches once hydrated", async () => {
		const container = serverHtmlOnPage(await renderOnServer(PAGE, { value: "medium" }));
		hydrateOnPage(container, RadioGroupPage, { value: "medium" });

		await userEvent.tab();

		await expect
			.element(page.elementLocator(container).getByRole("radio", { name: "medium" }))
			.toHaveFocus();
	});
});
