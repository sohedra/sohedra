// Input as a Field's control in a Form: its name, bind:value and bind:ref, and submit validation.
import { describe, expect, it, vi } from "vitest";

import { createRenderer, screen } from "../../shim/index.js";
import InputInForm from "./fixtures/input-in-form.svelte";

describe("<Input />", () => {
	const { render } = createRenderer();

	it("works as a Field's control in a Form, with bind:value and bind:ref", async () => {
		const onFormSubmit = vi.fn();
		const { user } = await render(InputInForm, { onFormSubmit });
		const input = screen.getByRole("textbox", { name: "Email" });

		expect(screen.getByTestId("ref")).toHaveTextContent("INPUT");
		expect(input).toHaveAttribute("name", "email");

		await user.click(screen.getByRole("button", { name: "Submit" }));
		expect(onFormSubmit).not.toHaveBeenCalled();
		expect(input).toHaveAttribute("aria-invalid", "true");
		expect(input).toHaveFocus();
		expect(screen.getByTestId("error")).toBeInTheDocument();

		await user.type(input, "a@example.com");
		expect(screen.getByTestId("value")).toHaveTextContent("a@example.com");
		expect(input).not.toHaveAttribute("aria-invalid");

		await user.click(screen.getByRole("button", { name: "Submit" }));
		expect(onFormSubmit).toHaveBeenCalledTimes(1);
		expect(onFormSubmit.mock.lastCall?.[0]).toEqual({ email: "a@example.com" });
	});
});
