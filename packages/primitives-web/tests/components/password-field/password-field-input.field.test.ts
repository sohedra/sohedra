// PasswordField.Input in a Field: an id its render snippet sets, and an Input part as its rendered
// element, which stays one control of the Field (one registration, one validation per edit).
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import PasswordFieldInField from "./fixtures/password-field-in-field.svelte";
import PasswordFieldRender from "./fixtures/password-field-render.svelte";

describe("PasswordField.Input", () => {
	describe("in a Field", () => {
		it("is focused, with data-focused, when it mounts with autofocus", async () => {
			const screen = await render(PasswordFieldInField, { control: { autofocus: true } });
			const input = screen.getByRole("textbox", { name: "Label" });
			await expect.element(input).toHaveFocus();
			await expect.element(input).toHaveAttribute("data-focused", "");
		});

		it("calls onValueChange with the new value", async () => {
			const onValueChange = vi.fn();
			const screen = await render(PasswordFieldInField, { control: { onValueChange } });

			await userEvent.fill(screen.getByRole("textbox", { name: "Label" }), "a");

			await expect.poll(() => onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.calls[0]?.[0]).toBe("a");
		});

		it("is named by Field.Label when its render snippet sets the id", async () => {
			const screen = await render(PasswordFieldRender, { mode: "own-id", field: {} });
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("id", "actual");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", "actual");
		});
	});

	describe("rendered as an Input part", () => {
		it("validates once per edit", async () => {
			const validate = vi.fn(() => null);
			const screen = await render(PasswordFieldRender, {
				mode: "input",
				renderInput: { "data-testid": "input" },
				field: { validationMode: "onChange", validate },
			});
			const input = screen.getByTestId("input");
			await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeInTheDocument();
			expect(screen.getByRole("textbox", { name: "Password" }).element()).toBe(input.element());
			expect(validate).not.toHaveBeenCalled();

			await userEvent.fill(input, "a");

			await expect.poll(() => validate.mock.calls.length).toBe(1);
			await expect.element(input).toHaveAttribute("data-dirty", "");
		});

		it("calls the Input part's own onValueChange once per edit", async () => {
			const onValueChange = vi.fn();
			const validate = vi.fn(() => null);
			const screen = await render(PasswordFieldRender, {
				mode: "input",
				toggle: false,
				renderInput: { "data-testid": "input", onValueChange },
				field: { validationMode: "onChange", validate },
			});
			const input = screen.getByTestId("input");
			await expect.element(input).not.toHaveAttribute("data-dirty");

			await userEvent.fill(input, "secret");

			await expect.poll(() => onValueChange.mock.calls.length).toBe(1);
			expect(onValueChange.mock.lastCall?.[0]).toBe("secret");
			await expect.element(input).toHaveValue("secret");
			await expect.element(input).toHaveAttribute("data-dirty", "");
			expect(validate).toHaveBeenCalledTimes(1);
		});

		it("keeps an explicit id, which a label and the toggle follow when it changes", async () => {
			const screen = await render(PasswordFieldRender, {
				mode: "input",
				field: {},
				input: { id: "password" },
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			const toggle = screen.getByRole("button", { name: "Show password" });
			await expect.element(input).toHaveAttribute("id", "password");
			await expect.element(toggle).toHaveAttribute("aria-controls", "password");

			await screen.rerender({ input: { id: "new-password" } });

			await expect.element(input).toHaveAttribute("id", "new-password");
			await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeInTheDocument();
			await expect.element(toggle).toHaveAttribute("aria-controls", "new-password");
		});

		it("lets the render snippet show Field parts beside it", async () => {
			const screen = await render(PasswordFieldRender, { mode: "input-with-error", field: {} });
			await expect.element(screen.getByTestId("render-error")).toHaveTextContent("Required");
		});

		it("passes the Field's state to the Input part's state functions", async () => {
			const screen = await render(PasswordFieldRender, {
				mode: "styled-input",
				field: { invalid: true },
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
			await expect.element(input).toHaveClass("invalid");
		});

		it("keeps a Form error when the edit is canceled", async () => {
			const screen = await render(PasswordFieldRender, {
				mode: "input",
				toggle: false,
				field: { name: "password" },
				form: { errors: { password: "Incorrect password" } },
				input: {
					onValueChange: (_value: string, details: { cancel: () => void }) => details.cancel(),
				},
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(screen.getByTestId("error")).toHaveTextContent("Incorrect password");

			await userEvent.fill(input, "a");

			await expect.element(screen.getByTestId("error")).toHaveTextContent("Incorrect password");
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
		});
	});

	describe("with a separate Field in its render snippet", () => {
		it("leaves that Field's control to it", async () => {
			const validatePassword = vi.fn(() => null);
			const onOtherValueChange = vi.fn();
			const validateOther = vi.fn(() => null);
			const screen = await render(PasswordFieldRender, {
				mode: "callback-field",
				toggle: false,
				input: { "data-testid": "password" },
				field: { validationMode: "onChange", validate: validatePassword },
				other: {
					field: { validationMode: "onChange", validate: validateOther },
					control: { onValueChange: onOtherValueChange },
				},
			});
			const other = screen.getByRole("textbox", { name: "Other" });
			await expect.element(other).toHaveAttribute("name", "other");

			await userEvent.fill(other, "a");

			await expect.poll(() => onOtherValueChange.mock.calls.length).toBe(1);
			expect(validateOther).toHaveBeenCalledTimes(1);

			await userEvent.fill(screen.getByTestId("password"), "a");

			await expect.poll(() => validatePassword.mock.calls.length).toBe(1);
		});
	});
});
