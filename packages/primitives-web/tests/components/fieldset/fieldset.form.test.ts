// The fields inside a disabled native `<fieldset>` in a Form: the browser bars their inputs, so
// a submit neither validates them nor sends their values.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import NativeFieldsetForm from "./fixtures/fieldset-native-fieldset-form.svelte";

describe("a native <fieldset disabled> in a Form", () => {
	it("submits without validating the fields inside it", async () => {
		const onFormSubmit = vi.fn();
		const screen = await render(NativeFieldsetForm, { onFormSubmit });

		await userEvent.click(screen.getByRole("button", { name: "Submit" }));

		await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
		// Validation would mark each field valid or invalid.
		expect(screen.container.querySelector("[data-valid], [data-invalid]")).toBeNull();
		expect(screen.container.querySelector('[data-testid="text-error"]')).toBeNull();
	});

	it("leaves the fields inside it out of the submitted values", async () => {
		const onFormSubmit = vi.fn();
		const screen = await render(NativeFieldsetForm, { onFormSubmit });

		await userEvent.click(screen.getByRole("button", { name: "Submit" }));

		await expect.poll(() => onFormSubmit.mock.calls.length).toBe(1);
		expect(onFormSubmit.mock.calls[0]![0]).toEqual({});
	});

	it("validates and sends the same fields once the fieldset is enabled", async () => {
		const onFormSubmit = vi.fn();
		const screen = await render(NativeFieldsetForm, { onFormSubmit, disabled: false });

		await userEvent.click(screen.getByRole("button", { name: "Submit" }));

		await expect.element(screen.getByTestId("text-error")).toBeInTheDocument();
		expect(onFormSubmit).not.toHaveBeenCalled();
	});
});
