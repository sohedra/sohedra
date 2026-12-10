// Input as a Field's control in a Form: the name it takes, bind:value and bind:ref, and the
// validation a submit runs.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import InputInForm from "./fixtures/input-in-form.svelte";

describe("Input", () => {
	describe("in a Field in a Form", () => {
		it("takes the field's name, binds its value and ref, and is validated on submit", async () => {
			const onFormSubmit = vi.fn();
			const screen = await render(InputInForm, { onFormSubmit });
			const input = screen.getByRole("textbox", { name: "Email" });
			const submit = screen.getByRole("button", { name: "Submit" });

			await expect.element(screen.getByTestId("ref")).toHaveTextContent("INPUT");
			await expect.element(input).toHaveAttribute("name", "email");

			await userEvent.click(submit);
			await expect.element(input).toHaveAttribute("aria-invalid", "true");
			expect(onFormSubmit).not.toHaveBeenCalled();
			await expect.element(input).toHaveFocus();
			await expect.element(screen.getByTestId("error")).toBeInTheDocument();

			await userEvent.type(input, "a@example.com");
			await expect.element(screen.getByTestId("value")).toHaveTextContent("a@example.com");
			await expect.element(input).not.toHaveAttribute("aria-invalid");

			await userEvent.click(submit);
			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ email: "a@example.com" });
		});
	});
});
