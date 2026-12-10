// Field.Root on its own: the disabled state every part shows, the baseline a remounted or swapped
// control keeps, the dirty and touched props, and validate() through bind:this.

import type { ComponentProps } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { tabAway } from "../../kit/kit-keyboard.js";
import FieldBound from "./fixtures/field-bound.svelte";
import FieldDemo from "./fixtures/field-demo.svelte";
import FieldNumberField from "./fixtures/field-number-field.svelte";

/** The demo, with its parts. */
async function setup(props: ComponentProps<typeof FieldDemo> = {}) {
	const screen = await render(FieldDemo, props);
	return {
		screen,
		root: screen.getByTestId("root"),
		control: screen.getByRole("textbox"),
		label: screen.getByTestId("label"),
		description: screen.getByTestId("description"),
		error: screen.getByTestId("error"),
	};
}

describe("Field.Root", () => {
	describe("disabled", () => {
		it("shows data-disabled on the root, the control, the label and the description", async () => {
			const { root, control, label, description } = await setup({ root: { disabled: true } });

			await expect.element(root).toHaveAttribute("data-disabled", "");
			await expect.element(control).toHaveAttribute("data-disabled", "");
			await expect.element(label).toHaveAttribute("data-disabled", "");
			await expect.element(description).toHaveAttribute("data-disabled", "");
		});

		it("keeps an explicitly invalid field marked invalid while disabled", async () => {
			const { root, control, label, description } = await setup({
				root: { disabled: true, invalid: true },
			});

			await expect.element(root).toHaveAttribute("data-invalid", "");
			await expect.element(control).toHaveAttribute("data-invalid", "");
			await expect.element(label).toHaveAttribute("data-invalid", "");
			await expect.element(description).toHaveAttribute("data-invalid", "");

			// It does not participate in native constraint validation.
			await expect.element(control).not.toHaveAttribute("aria-invalid");
		});

		// The other half of the rule above: computed validity (native constraints and `validate`) is
		// suppressed while disabled.
		it("drops computed invalidity while disabled", async () => {
			const { screen, root, control } = await setup({ root: { validate: () => "error" } });

			screen.component.validate();
			await expect.element(root).toHaveAttribute("data-invalid", "");
			await expect.element(control).toHaveAttribute("aria-invalid", "true");

			await screen.rerender({ root: { validate: () => "error", disabled: true } });

			await expect.element(root).not.toHaveAttribute("data-invalid");
			await expect.element(root).not.toHaveAttribute("data-valid");
			await expect.element(control).not.toHaveAttribute("aria-invalid");
		});
	});

	describe("when the control is replaced", () => {
		it("keeps the original baseline when a bound control remounts", async () => {
			const screen = await render(FieldBound, { initial: "a" });
			const root = screen.getByTestId("root");
			const toggle = screen.getByRole("button", { name: "toggle" });

			await userEvent.fill(screen.getByRole("textbox"), "b");
			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.click(toggle);
			await userEvent.click(toggle);

			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.fill(screen.getByRole("textbox"), "a");
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});

		it("keeps the field's baseline when the control is swapped for another", async () => {
			const { screen, root, control } = await setup({ control: { defaultValue: "a" } });

			await screen.rerender({ swapTo: { defaultValue: "x" } });

			await userEvent.fill(control, "y");
			await expect.element(root).toHaveAttribute("data-dirty", "");

			// The baseline is still the field's original value, not the swapped-in control's default.
			await userEvent.fill(control, "a");
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});

		it("clears dirty once an empty text control that took over from an empty NumberField is empty again", async () => {
			const screen = await render(FieldNumberField, { swappable: true });
			const root = screen.getByTestId("root");

			await userEvent.click(screen.getByRole("button", { name: "swap" }));
			const control = screen.getByTestId("control");
			await expect.element(root).not.toHaveAttribute("data-dirty");

			await userEvent.fill(control, "x");
			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.fill(control, "");
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});
	});

	describe("with a NumberField, whose empty value is null", () => {
		it("clears data-dirty once the number returns to its empty initial value", async () => {
			const screen = await render(FieldNumberField);
			const root = screen.getByTestId("root");
			const control = screen.getByTestId("control");

			await expect.element(root).not.toHaveAttribute("data-dirty");

			await userEvent.fill(control, "5");
			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.fill(control, "");
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});

		it("takes its baseline once, so emptying the number clears data-dirty", async () => {
			const screen = await render(FieldNumberField);
			const root = screen.getByTestId("root");
			const control = screen.getByTestId("control");

			await userEvent.fill(control, "5");
			await expect.element(root).toHaveAttribute("data-dirty", "");

			await userEvent.fill(control, "");
			await expect.element(root).not.toHaveAttribute("data-dirty");
		});
	});

	describe("dirty", () => {
		it("shows the dirty state it is given on every part", async () => {
			const { root, control, label, description } = await setup({ root: { dirty: true } });

			await expect.element(root).toHaveAttribute("data-dirty");
			await expect.element(control).toHaveAttribute("data-dirty");
			await expect.element(label).toHaveAttribute("data-dirty");
			await expect.element(description).toHaveAttribute("data-dirty");
		});

		it("uses the dirty state it is given for required validation", async () => {
			const { control, error } = await setup({
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
			});

			await userEvent.click(control);
			await tabAway();

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			await expect.poll(() => error.query()).not.toBe(null);
		});

		it("keeps the marked-dirty state when the dirty prop is removed before validation", async () => {
			const { screen, control, error } = await setup({
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
			});

			await screen.rerender({ root: { validationMode: "onBlur" } });

			await userEvent.click(control);
			await tabAway();

			await expect.element(control).toHaveAttribute("aria-invalid", "true");
			await expect.poll(() => error.query()).not.toBe(null);
		});

		it("keeps the last dirty prop value when the prop is removed", async () => {
			const { screen, control, error } = await setup({
				root: { dirty: true, validationMode: "onBlur" },
				control: { required: true },
			});

			await userEvent.click(control);
			await tabAway();

			await expect.element(control).toHaveAttribute("aria-invalid", "true");

			await screen.rerender({ root: { dirty: false, validationMode: "onBlur" } });
			await screen.rerender({ root: { validationMode: "onBlur" } });

			await userEvent.click(control);
			await tabAway();

			await expect.element(control).not.toHaveAttribute("aria-invalid");
			await expect.poll(() => error.query()).toBe(null);
		});

		it("doesn't change the dirty state it is given when the user types", async () => {
			const { root, control } = await setup({ root: { dirty: false } });

			await userEvent.fill(control, "changed");

			await expect.element(root).not.toHaveAttribute("data-dirty");
		});
	});

	describe("touched", () => {
		it("shows the touched state it is given on every part", async () => {
			const { root, control, label, description } = await setup({ root: { touched: true } });

			await expect.element(root).toHaveAttribute("data-touched");
			await expect.element(control).toHaveAttribute("data-touched");
			await expect.element(label).toHaveAttribute("data-touched");
			await expect.element(description).toHaveAttribute("data-touched");
		});

		it("doesn't change the touched state it is given on blur", async () => {
			const { root, control } = await setup({ root: { touched: false } });

			await userEvent.click(control);
			await tabAway();

			await expect.element(root).not.toHaveAttribute("data-touched");
		});
	});

	describe("validate()", () => {
		it("validates the field when it is called", async () => {
			const { screen, error } = await setup({
				root: { name: "username" },
				control: { defaultValue: "", required: true },
			});

			expect(error.query()).toBe(null);

			screen.component.validate();

			await expect.poll(() => error.query()).not.toBe(null);
		});

		it("validates a field without a mounted control", async () => {
			const { screen } = await setup({
				root: { validate: () => "Logical field error" },
				mounted: false,
			});

			screen.component.validate();

			await expect.element(screen.getByText("Logical field error")).toBeVisible();
		});

		it("validates the control's current value", async () => {
			const validate = vi.fn((value: unknown) => (value === "valid" ? null : "error"));
			const { screen, control, error } = await setup({ root: { validate } });

			await userEvent.fill(control, "valid");
			screen.component.validate();

			await expect.poll(() => validate.mock.lastCall?.[0]).toBe("valid");
			expect(error.query()).toBe(null);
		});
	});
});
