// The accessibility tree of OTPField on a page, in the states a user meets it in, and the axe
// checks for each state: empty, part-filled, filled, disabled and invalid.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { expectNoAxeViolations } from "../../kit/kit-axe.js";
import OTPFieldPage from "./fixtures/otp-field-page.svelte";

describe("OTPField accessibility tree", () => {
	it("shows every slot named by the label", async () => {
		const screen = await render(OTPFieldPage, { value: "12" });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Verification code
			- group "Verification code":
			  - textbox "Verification code": "1"
			  - textbox "Verification code": "2"
			  - textbox "Verification code"
			  - textbox "Verification code"
		`);
	});

	it("shows the disabled state", async () => {
		const screen = await render(OTPFieldPage, { disabled: true });
		await expect.element(screen.locator).toMatchAriaInlineSnapshot(`
			- text: Verification code
			- group "Verification code":
			  - textbox "Verification code" [disabled]
			  - textbox "Verification code" [disabled]
			  - textbox "Verification code" [disabled]
			  - textbox "Verification code" [disabled]
		`);
	});
});

describe("OTPField axe", () => {
	it.each([
		["empty", {}],
		["part-filled", { value: "12" }],
		["filled", { value: "1234" }],
		["disabled", { disabled: true }],
		["invalid", { invalid: true, value: "12" }],
	])("has no violations %s", async (_name, props) => {
		const screen = await render(OTPFieldPage, props);
		await expect.element(screen.getByRole("textbox").first()).toBeInTheDocument();
		await expectNoAxeViolations();
	});
});
