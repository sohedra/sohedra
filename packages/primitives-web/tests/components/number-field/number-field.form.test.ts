// NumberField in a form: the form its inputs belong to.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import NumberFieldInForm from "./fixtures/number-field-in-form.svelte";

describe("NumberField.Root", () => {
	describe("with a form named by `form`", () => {
		it("gives the visible input that form, so it doesn't block the form it sits in", async () => {
			const onFormSubmit = vi.fn();
			const screen = await render(NumberFieldInForm, {
				form: "other",
				required: true,
				name: "amount",
				onFormSubmit,
			});

			await expect.element(screen.getByRole("textbox")).toHaveAttribute("form", "other");
			await userEvent.click(screen.getByRole("button", { name: "Submit" }));
			await vi.waitFor(() => expect(onFormSubmit).toHaveBeenCalledTimes(1));
		});
	});
});
