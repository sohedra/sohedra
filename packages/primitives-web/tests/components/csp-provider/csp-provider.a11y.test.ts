// A page under a Content Security Policy for assistive technology: CSPProvider renders no element,
// so the tree and the axe checks are those of the Select or the ScrollArea inside it, closed and open.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import CspProviderPage from "./fixtures/csp-provider-page.svelte";
import CspProviderScrollAreaPage from "./fixtures/csp-provider-scroll-area-page.svelte";

describe("CSPProvider accessibility tree", () => {
	it("shows the Select inside it", async () => {
		const screen = await render(CspProviderPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Fruit
			- combobox "Fruit": apple
		`);
	});
});

describe("CSPProvider axe", () => {
	it("has no violations around a part", async () => {
		const screen = await render(CspProviderScrollAreaPage);
		await expect.element(screen.getByText("Notes")).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations around an open Select whose popup renders an inline style", async () => {
		const screen = await render(CspProviderPage);
		await userEvent.click(screen.getByRole("combobox"));
		await expect.element(page.getByRole("option", { name: "Pear" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
