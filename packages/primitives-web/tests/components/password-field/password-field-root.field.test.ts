// PasswordField.Root in a Field and a Fieldset: what disables it there, and the id it registers
// with the Field, which the label and the toggle name.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import PasswordFieldInField from "./fixtures/password-field-in-field.svelte";
import PasswordFieldInFieldset from "./fixtures/password-field-in-fieldset.svelte";

describe("PasswordField.Root", () => {
	describe("in a Fieldset without a Field", () => {
		it("is disabled by the Fieldset, and a press on a non-native toggle changes nothing", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldInFieldset, {
				fieldset: { disabled: true },
				onRevealedChange,
				spanToggle: true,
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "password");

			// A native `<fieldset disabled>` doesn't stop a click on a non-native toggle, but a real
			// pointer refuses to press inside one, so the click is scripted.
			dispatch(screen.getByTestId("toggle"), "click");

			await expect.element(input).toHaveAttribute("type", "password");
			expect(onRevealedChange).not.toHaveBeenCalled();
		});
	});

	describe("in a Field", () => {
		it("is disabled by the Field", async () => {
			const screen = await render(PasswordFieldInField, { root: { disabled: true } });
			await expect.element(screen.getByRole("textbox", { name: "Label" })).toBeDisabled();
			await expect.element(screen.getByRole("button", { name: "Show password" })).toBeDisabled();
		});

		it("registers its id with the Field, which the label and the toggle name", async () => {
			const screen = await render(PasswordFieldInField, { id: "password" });
			const input = screen.getByRole("textbox", { name: "Label" });

			await expect.element(input).toHaveAttribute("id", "password");
			await expect.element(screen.getByTestId("label")).toHaveAttribute("for", "password");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", "password");
		});
	});
});
