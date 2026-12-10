// NumberField.Decrement: its name, the input it controls, and snapOnStep.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** The demo with only the Decrement, starting at 0. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, { defaultValue: 0, withIncrement: false, ...props });
	return {
		screen,
		input: screen.getByRole("textbox"),
		button: screen.getByRole("button", { name: "Decrease" }),
	};
}

describe("NumberField.Decrement", () => {
	describe("ARIA attributes", () => {
		it("has the Decrease label", async () => {
			const { button } = await setup({ withInput: false, defaultValue: undefined });
			const label = "Decrease";
			await expect.element(button).toHaveAccessibleName(label);
		});

		it("names the input it controls in aria-controls", async () => {
			const { input, button } = await setup({ readOnly: true });
			await expect.element(button).toHaveAttribute("aria-controls", input.element().id);
		});
	});

	describe("prop: snapOnStep", () => {
		it("decrements by the exact step without rounding when snapOnStep is false", async () => {
			const { input, button } = await setup({ defaultValue: 2.7, step: 2, snapOnStep: false });

			await userEvent.click(button);

			await expect.element(input).toHaveValue((0.7).toLocaleString());
		});

		it("snaps each decrement when snapOnStep is true", async () => {
			const { input, button } = await setup({ defaultValue: 1.3, snapOnStep: true });

			await userEvent.click(button);

			await expect.element(input).toHaveValue("1");

			await userEvent.fill(input, "1.9");
			await userEvent.click(button);

			await expect.element(input).toHaveValue("1");

			await userEvent.fill(input, "-0.2");
			await userEvent.click(button);

			await expect.element(input).toHaveValue("-1");
		});

		it("snaps decrements to the grid that starts at min", async () => {
			const { input, button } = await setup({ defaultValue: 8, min: 1, step: 2, snapOnStep: true });

			await userEvent.click(button);
			await expect.element(input).toHaveValue("7");

			await userEvent.click(button);
			await expect.element(input).toHaveValue("5");

			await userEvent.fill(input, "9.112");
			await userEvent.click(button);
			await expect.element(input).toHaveValue("9");

			await userEvent.fill(input, "1.112");
			await userEvent.click(button);
			await expect.element(input).toHaveValue("1");
		});
	});
});
