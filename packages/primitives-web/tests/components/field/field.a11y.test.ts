// Accessibility checks (axe-core) for Field: valid, invalid with its error shown, disabled,
// required, and a Field.Item.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import AxeField from "./fixtures/field-axe.svelte";

describe("Field axe", () => {
	it.each([
		["valid", {}],
		["invalid, with the error shown", { invalid: true }],
		["disabled", { disabled: true }],
		["required", { required: true }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(AxeField, props);
		await expect.element(screen.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
		await expectNoAxeViolations();
	});

	it("has no violations once native validation fails", async () => {
		const screen = await render(AxeField, { required: true });
		const input = screen.getByRole("textbox", { name: "Email" });
		await userEvent.click(input);
		await userEvent.tab();
		await expect.element(screen.getByText("Enter a valid email.")).toBeVisible();
		await expectNoAxeViolations();
	});
});
