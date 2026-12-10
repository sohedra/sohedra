// A right-to-left page for assistive technology: the accessibility tree of a radio group in a
// DirectionProvider, and the axe checks around it and around a composite.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import DirectionProviderPage from "./fixtures/direction-provider-page.svelte";
import DirectionProviderTabs from "./fixtures/direction-provider-tabs.svelte";

describe("DirectionProvider accessibility tree", () => {
	it("shows the radio group it holds, named and checked as without a provider", async () => {
		const screen = await render(DirectionProviderPage);
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Size
			- radiogroup "Size":
			  - radio "small" [checked]
			  - text: small
			  - radio "large"
			  - text: large
		`);
	});
});

describe("DirectionProvider axe", () => {
	it("has no violations around a right-to-left radio group", async () => {
		const screen = await render(DirectionProviderPage);
		await expect.element(screen.getByRole("radio", { name: "large" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations around a composite", async () => {
		const screen = await render(DirectionProviderTabs);
		await expect.element(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
