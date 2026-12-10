// Fieldset.Root: the native disabled attribute it renders, and which of two nested fieldsets
// decides that a field is disabled.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import FieldsetDemo from "./fixtures/fieldset-demo.svelte";
import FieldsetNested from "./fixtures/fieldset-nested.svelte";

describe("Fieldset.Root", () => {
	it("sets the native disabled attribute, which disables its fields", async () => {
		const screen = await render(FieldsetDemo, { root: { disabled: true }, legend: false });

		await expect.element(screen.getByRole("group")).toHaveAttribute("disabled");
		await expect.element(screen.getByRole("textbox")).toBeDisabled();
	});

	describe("when nested", () => {
		it("keeps the inner fieldset disabled while the outer one is", async () => {
			const screen = await render(FieldsetNested, { outerDisabled: true });

			await expect.element(screen.getByTestId("inner")).toHaveAttribute("disabled");
			await expect.element(screen.getByTestId("inner")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByText("Inner")).toHaveAttribute("data-disabled");
			await expect.element(screen.getByRole("textbox")).toHaveAttribute("disabled");
		});

		it("updates which fieldset disables the field in both directions", async () => {
			const screen = await render(FieldsetNested, { outerDisabled: false, innerDisabled: true });
			const inner = screen.getByTestId("inner");
			const control = screen.getByRole("textbox");
			const root = screen.getByTestId("root");

			await expect.element(control).toBeDisabled();
			await expect.element(root).toHaveAttribute("data-disabled");
			await expect.element(inner).toHaveAttribute("data-disabled");

			await screen.rerender({ outerDisabled: true, innerDisabled: true });
			await screen.rerender({ outerDisabled: true, innerDisabled: false });
			await expect.element(control).toBeDisabled();
			await expect.element(root).toHaveAttribute("data-disabled");
			await expect.element(inner).toHaveAttribute("data-disabled");

			await screen.rerender({ outerDisabled: false, innerDisabled: false });
			await expect.element(control).not.toBeDisabled();
			await expect.element(root).not.toHaveAttribute("data-disabled");
			await expect.element(inner).not.toHaveAttribute("data-disabled");
			await expect.element(inner).not.toHaveAttribute("disabled");
		});
	});
});
