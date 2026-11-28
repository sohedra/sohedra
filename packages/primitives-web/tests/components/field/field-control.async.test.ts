// Labels and messages that arrive late, in async mode only: inside a `<svelte:boundary>` showing its
// `pending` snippet the parts are created off the document, so the control's and fieldset's aria
// attributes must not name them until they arrive.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import FieldLateLabels from "./fixtures/field-late-labels.svelte";

describe("Field.Control", () => {
	describe("with parts that are still loading", () => {
		it("isn't named or described by them until they are in the document", async () => {
			const content = Promise.withResolvers<string>();
			const screen = await render(FieldLateLabels, { promise: content.promise });
			const control = screen.getByTestId("control");
			const fieldset = screen.getByTestId("fieldset");

			await screen.rerender({ shown: true });
			await expect.element(screen.getByTestId("pending")).toBeInTheDocument();
			await expect.element(control).not.toHaveAttribute("aria-labelledby");
			await expect.element(control).not.toHaveAttribute("aria-describedby");
			await expect.element(fieldset).not.toHaveAttribute("aria-labelledby");

			content.resolve("Late");

			const label = screen.getByTestId("label");
			await expect.element(label).toBeInTheDocument();
			await expect.element(control).toHaveAttribute("aria-labelledby", label.element().id);
			await expect
				.element(control)
				.toHaveAttribute(
					"aria-describedby",
					`${screen.getByTestId("description").element().id} ${screen.getByTestId("error").element().id}`,
				);
			await expect
				.element(fieldset)
				.toHaveAttribute("aria-labelledby", screen.getByTestId("legend").element().id);
		});
	});
});
