// Accessibility checks (axe-core) for Fieldset: enabled and disabled.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import FieldsetAxe from "./fixtures/fieldset-axe.svelte";

describe("Fieldset axe", () => {
	it.each([
		["enabled", {}],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(FieldsetAxe, props);
		await expect
			.element(screen.getByRole("group", { name: "Billing details" }))
			.toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
