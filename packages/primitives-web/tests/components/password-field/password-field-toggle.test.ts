// PasswordField.Toggle: a press toggles the visibility, `aria-pressed` and data-revealed show it, it
// never submits a form, `disabled` and a non-native toggle, and the user's click handler.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

describe("PasswordField.Toggle", () => {
	it("toggles the password's visibility when pressed", async () => {
		const screen = await render(PasswordFieldDemo);
		const input = screen.getByRole("textbox", { name: "Password" });
		const toggle = screen.getByRole("button", { name: "Show password" });
		await expect.element(input).toHaveAttribute("type", "password");

		await userEvent.click(toggle);
		await expect.element(input).toHaveAttribute("type", "text");

		await userEvent.click(toggle);
		await expect.element(input).toHaveAttribute("type", "password");
	});

	it("shows the visibility through aria-pressed and data-revealed", async () => {
		const screen = await render(PasswordFieldDemo);
		const toggle = screen.getByRole("button", { name: "Show password" });
		await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
		await expect.element(toggle).not.toHaveAttribute("data-revealed");

		await userEvent.click(toggle);

		await expect.element(toggle).toHaveAttribute("aria-pressed", "true");
		await expect.element(toggle).toHaveAttribute("data-revealed", "");
	});

	it("stays a button that submits nothing when the user passes type submit", async () => {
		const screen = await render(PasswordFieldDemo, { toggle: { type: "submit" } });
		await expect
			.element(screen.getByRole("button", { name: "Show password" }))
			.toHaveAttribute("type", "button");
	});

	it("has no name of its own, so the page gives it one in its language", async () => {
		const screen = await render(PasswordFieldDemo, { toggle: { "aria-label": undefined } });
		await expect.element(screen.getByRole("button")).not.toHaveAttribute("aria-label");
	});

	describe("prop: disabled", () => {
		it("disables the native button", async () => {
			const screen = await render(PasswordFieldDemo, { toggle: { disabled: true } });
			const toggle = screen.getByRole("button", { name: "Show password" });
			// A disabled native button gets no click; the non-native case below covers the press.
			await expect.element(toggle).toBeDisabled();
			await expect.element(toggle).toHaveAttribute("data-disabled", "");
		});
	});

	describe("prop: nativeButton", () => {
		it("toggles the visibility as a non-native button", async () => {
			const screen = await render(PasswordFieldDemo, { spanToggle: true });

			await userEvent.click(screen.getByTestId("toggle"));

			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "text");
		});

		it("shows disabled through aria-disabled and ignores a press when disabled", async () => {
			const screen = await render(PasswordFieldDemo, {
				spanToggle: true,
				toggle: { disabled: true },
			});
			const toggle = screen.getByTestId("toggle");
			await expect.element(toggle).toHaveAttribute("aria-disabled", "true");
			await expect.element(toggle).not.toHaveAttribute("disabled");

			await userEvent.click(toggle, { force: true });

			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "password");
		});
	});

	describe("the user's click handler", () => {
		it("stops the toggle when it calls preventSohedraHandler", async () => {
			const screen = await render(PasswordFieldDemo, {
				toggle: {
					onclick: (event: { preventSohedraHandler: () => void }) => event.preventSohedraHandler(),
				},
			});

			// A bare click, as the originals dispatched it.
			dispatch(screen.getByRole("button", { name: "Show password" }), "click");

			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "password");
		});

		it("runs, and the toggle still toggles", async () => {
			const onclick = vi.fn();
			const screen = await render(PasswordFieldDemo, { toggle: { onclick } });

			await userEvent.click(screen.getByRole("button", { name: "Show password" }));

			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "text");
			expect(onclick).toHaveBeenCalledTimes(1);
		});
	});
});
