// PasswordField.Group: the visibility, the disabled state and a Field's state, through its data
// attributes and its state functions.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";
import PasswordFieldInField from "./fixtures/password-field-in-field.svelte";

describe("PasswordField.Group", () => {
	it("shows the visibility through data-revealed and its state functions", async () => {
		const screen = await render(PasswordFieldDemo, {
			defaultRevealed: true,
			group: {
				"data-testid": "group",
				class: (state: { revealed: boolean }) => (state.revealed ? "revealed" : "hidden"),
			},
		});
		const group = screen.getByTestId("group");
		await expect.element(group).toHaveClass("revealed");
		await expect.element(group).toHaveAttribute("data-revealed", "");

		await userEvent.click(screen.getByRole("button", { name: "Show password" }));

		await expect.element(group).toHaveClass("hidden");
		await expect.element(group).not.toHaveAttribute("data-revealed");
	});

	it("has data-disabled when the Root is disabled", async () => {
		const screen = await render(PasswordFieldDemo, {
			disabled: true,
			group: { "data-testid": "group" },
		});
		await expect.element(screen.getByTestId("group")).toHaveAttribute("data-disabled", "");
	});

	describe("in a Field", () => {
		it("has data-disabled when the Field is disabled", async () => {
			const screen = await render(PasswordFieldInField, {
				root: { disabled: true },
				group: { "data-testid": "group" },
			});
			await expect.element(screen.getByTestId("group")).toHaveAttribute("data-disabled", "");
		});

		it("shows the Field's state", async () => {
			const screen = await render(PasswordFieldInField, {
				root: { invalid: true },
				group: { "data-testid": "group" },
			});
			const group = screen.getByTestId("group");
			await expect.element(group).toHaveAttribute("data-invalid", "");
			await expect.element(group).not.toHaveAttribute("data-focused");

			document.querySelector("input")!.focus();

			await expect.element(group).toHaveAttribute("data-focused", "");
		});
	});
});
