// PasswordField.Root: the visibility it starts with and holds, onRevealedChange from the toggle,
// `disabled` on the input and the toggle, and the input's id from `id`.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import PasswordFieldControlled from "./fixtures/password-field-controlled.svelte";
import PasswordFieldDemo from "./fixtures/password-field-demo.svelte";

describe("PasswordField.Root", () => {
	describe("visibility", () => {
		it("hides the password by default", async () => {
			const screen = await render(PasswordFieldDemo);
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-pressed", "false");
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "password");
		});

		it("starts revealed with defaultRevealed", async () => {
			const screen = await render(PasswordFieldDemo, { defaultRevealed: true });
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "text");
		});

		it("follows a revealed value set from outside", async () => {
			const screen = await render(PasswordFieldDemo, { revealed: false });
			const input = screen.getByRole("textbox", { name: "Password" });
			await expect.element(input).toHaveAttribute("type", "password");

			await screen.rerender({ revealed: true });
			await expect.element(input).toHaveAttribute("type", "text");
		});

		it("only reports a press while the app holds the visibility and refuses it", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldControlled, { declines: "all", onRevealedChange });
			const input = screen.getByRole("textbox", { name: "Password" });

			await userEvent.click(screen.getByRole("button", { name: "Show password" }));

			await expect.poll(() => onRevealedChange.mock.calls.length).toBe(1);
			expect(onRevealedChange.mock.calls[0]![0]).toBe(true);
			await expect.element(input).toHaveAttribute("type", "password");
		});
	});

	describe("prop: onRevealedChange", () => {
		it("is called when the toggle is pressed, with the press and the toggle", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldDemo, { onRevealedChange });
			const toggle = screen.getByRole("button", { name: "Show password" });

			await userEvent.click(toggle);

			await expect.poll(() => onRevealedChange.mock.calls.length).toBe(1);
			const [revealed, details] = onRevealedChange.mock.calls[0]!;
			expect(revealed).toBe(true);
			expect(details.reason).toBe("none");
			expect(details.event).toBeInstanceOf(MouseEvent);
			expect(details.trigger).toBe(toggle.element());
		});

		it("keeps the password hidden when it cancels", async () => {
			const onRevealedChange = vi.fn((_revealed: boolean, details: { cancel: () => void }) =>
				details.cancel(),
			);
			const screen = await render(PasswordFieldDemo, { onRevealedChange });

			await userEvent.click(screen.getByRole("button", { name: "Show password" }));

			await expect.poll(() => onRevealedChange.mock.calls.length).toBe(1);
			await expect
				.element(screen.getByRole("textbox", { name: "Password" }))
				.toHaveAttribute("type", "password");
		});
	});

	describe("prop: disabled", () => {
		it("disables the input and the toggle", async () => {
			const onRevealedChange = vi.fn();
			const screen = await render(PasswordFieldDemo, {
				disabled: true,
				onRevealedChange,
				spanToggle: true,
			});
			const toggle = screen.getByTestId("toggle");

			await expect.element(screen.getByRole("textbox", { name: "Password" })).toBeDisabled();
			await expect.element(toggle).toHaveAttribute("aria-disabled", "true");
			await expect.element(toggle).toHaveAttribute("data-disabled", "");

			await userEvent.click(toggle, { force: true });

			expect(onRevealedChange).not.toHaveBeenCalled();
		});
	});

	describe("prop: id", () => {
		it("sets the input's id, points the toggle at it and follows a new one", async () => {
			const screen = await render(PasswordFieldDemo, {
				id: "first",
				group: { "data-testid": "group" },
			});
			const input = screen.getByRole("textbox", { name: "Password" });
			const toggle = screen.getByRole("button", { name: "Show password" });

			await expect.element(input).toHaveAttribute("id", "first");
			await expect.element(toggle).toHaveAttribute("aria-controls", "first");
			await expect.element(screen.getByTestId("group")).not.toHaveAttribute("id");

			await screen.rerender({ id: "second" });

			await expect.element(input).toHaveAttribute("id", "second");
			await expect.element(toggle).toHaveAttribute("aria-controls", "second");
		});

		it("points the toggle at a generated id without one", async () => {
			const screen = await render(PasswordFieldDemo);
			const input = screen.getByRole("textbox", { name: "Password" });
			const id = input.element().id;

			expect(id).not.toBe("");
			await expect
				.element(screen.getByRole("button", { name: "Show password" }))
				.toHaveAttribute("aria-controls", id);
		});
	});
});
