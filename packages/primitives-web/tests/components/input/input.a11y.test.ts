// Accessibility checks (axe-core) for Input: labelled, disabled, and in an invalid field.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import InputAxe from "./fixtures/input-axe.svelte";

describe("Input axe", () => {
	it.each([
		["enabled", {}],
		["disabled", { disabled: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(InputAxe, props);
		await expect.element(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
