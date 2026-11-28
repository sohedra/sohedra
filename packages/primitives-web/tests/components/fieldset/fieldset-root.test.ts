// Fieldset.Root: the native disabled attribute, and disabled precedence between nested fieldsets.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import FieldsetNested from "./fixtures/fieldset-nested.svelte";
import FieldsetWithLegend from "./fixtures/fieldset-with-legend.svelte";

describe("Fieldset.Root", () => {
	it("sets the native disabled attribute", async () => {
		await render(FieldsetWithLegend, { disabled: true, showLegend: false });

		await expect.element(page.getByTestId("fieldset")).toHaveAttribute("disabled");
		await expect.element(page.getByRole("textbox")).toBeDisabled();
	});

	it("keeps nested fieldsets disabled when an ancestor fieldset is disabled", async () => {
		await render(FieldsetNested, { outerDisabled: true });

		await expect.element(page.getByTestId("inner")).toHaveAttribute("disabled");
		await expect.element(page.getByTestId("inner")).toHaveAttribute("data-disabled");
		await expect.element(page.getByTestId("legend")).toHaveAttribute("data-disabled");
		await expect.element(page.getByTestId("control")).toHaveAttribute("disabled");
	});

	it("updates nested disabled precedence in both directions", async () => {
		const { rerender } = await render(FieldsetNested, {
			outerDisabled: false,
			innerDisabled: true,
		});
		const inner = page.getByTestId("inner");
		const control = page.getByTestId("control");
		const root = page.getByTestId("root");

		await expect.element(control).toBeDisabled();
		await expect.element(root).toHaveAttribute("data-disabled");
		await expect.element(inner).toHaveAttribute("data-disabled");

		await rerender({ outerDisabled: true, innerDisabled: true });
		await rerender({ outerDisabled: true, innerDisabled: false });
		await expect.element(control).toBeDisabled();
		await expect.element(root).toHaveAttribute("data-disabled");
		await expect.element(inner).toHaveAttribute("data-disabled");

		await rerender({ outerDisabled: false, innerDisabled: false });
		await expect.element(control).not.toBeDisabled();
		await expect.element(root).not.toHaveAttribute("data-disabled");
		await expect.element(inner).not.toHaveAttribute("data-disabled");
		await expect.element(inner).not.toHaveAttribute("disabled");
	});
});
