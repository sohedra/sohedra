// Field.Control and Enter: it validates outside a form, waits for a Form's implicit submission and
// validates when none follows, and validates at once in a plain `<form>`.

import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { nextTask } from "../../kit/kit-frames.js";
import FieldBoundInForm from "./fixtures/field-bound-in-form.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";

/** The control in a Form or a plain form. */
async function setup(props: ComponentProps<typeof FieldBoundInForm> = {}) {
	const screen = await render(FieldBoundInForm, props);
	return { screen, control: screen.getByTestId("control") };
}

describe("Field.Control", () => {
	describe("when Enter is pressed outside a form", () => {
		it("validates the field", async () => {
			const validate = vi.fn(() => null);
			const screen = await render(FieldDemo, {
				root: { validate },
				control: { defaultValue: "a" },
			});
			const control = screen.getByRole("textbox");

			await userEvent.click(control);
			await userEvent.keyboard("{Enter}");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
		});
	});

	// In a Form, Enter waits a task: the Form's submit (which validates every field) comes first,
	// and the control validates itself only when no submit followed.
	describe("when Enter is pressed in a Form", () => {
		it("validates once when Enter submits the form", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				root: { validate },
				control: { defaultValue: "a" },
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");
			await nextTask();

			expect(validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).toHaveBeenCalledTimes(1);
		});

		it("validates when Enter doesn't submit the form", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				root: { validate },
				control: { defaultValue: "a" },
				submitButton: "none",
				extraInput: true,
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).not.toHaveBeenCalled();
		});

		it("validates when a disabled submit button blocks the submission", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				root: { validate },
				control: { defaultValue: "a" },
				submitButton: "disabled",
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).not.toHaveBeenCalled();
		});

		it("validates the latest value when Enter doesn't submit the form", async () => {
			const validate = vi.fn((_value: unknown) => null);
			const { control } = await setup({
				initial: "a",
				root: { validate },
				submitButton: "none",
				extraInput: true,
				clearOnKeyDown: true,
			});

			await userEvent.click(control);
			await userEvent.keyboard("{Enter}");

			await expect.poll(() => validate).toHaveBeenCalledTimes(1);
			expect(validate.mock.lastCall?.[0]).toBe("");
		});
	});

	// In a plain `<form>`, without a Form, Enter validates right away and the browser then submits
	// implicitly.
	describe("when Enter is pressed in a plain form", () => {
		it("validates once, right away, when Enter submits a plain form", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				plain: true,
				initial: "a",
				root: { validate },
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");

			expect(validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).toHaveBeenCalledTimes(1);
		});

		it("validates right away when Enter doesn't submit a plain form", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				plain: true,
				initial: "a",
				root: { validate },
				submitButton: "none",
				extraInput: true,
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");

			expect(validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).not.toHaveBeenCalled();
		});

		it("validates right away when a disabled submit button blocks a plain form's submission", async () => {
			const validate = vi.fn(() => null);
			const handleSubmit = vi.fn();
			const { control } = await setup({
				plain: true,
				initial: "a",
				root: { validate },
				submitButton: "disabled",
				onSubmit: handleSubmit,
			});

			await userEvent.type(control, "[Enter]");

			expect(validate).toHaveBeenCalledTimes(1);
			expect(handleSubmit).not.toHaveBeenCalled();
		});
	});
});
