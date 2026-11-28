// Labels and messages that arrive late, in async mode only: inside a `<svelte:boundary>` showing its
// `pending` snippet the parts are created off the document, so the control's and fieldset's aria
// attributes must not name them until they arrive.
import { describe, expect, it } from "vitest";

import { act, createRenderer, screen, waitFor } from "../../shim/index.js";
import LateLabelsField from "./fixtures/field-late-labels.svelte";

describe("Field and Fieldset parts that are still loading", () => {
	const { render } = createRenderer();

	it("aren't named by aria attributes until they are in the document", async () => {
		const content = Promise.withResolvers<string>();
		const { setProps } = await render(LateLabelsField, { promise: content.promise });

		await setProps({ shown: true });
		await screen.findByTestId("pending");
		const control = screen.getByTestId("control");
		const fieldset = screen.getByTestId("fieldset");
		expect(control).not.toHaveAttribute("aria-labelledby");
		expect(control).not.toHaveAttribute("aria-describedby");
		expect(fieldset).not.toHaveAttribute("aria-labelledby");

		await act(async () => content.resolve("Late"));

		const label = await screen.findByTestId("label");
		await waitFor(() => {
			expect(control).toHaveAttribute("aria-labelledby", label.id);
		});
		expect(control).toHaveAttribute(
			"aria-describedby",
			`${screen.getByTestId("description").id} ${screen.getByTestId("error").id}`,
		);
		expect(fieldset).toHaveAttribute("aria-labelledby", screen.getByTestId("legend").id);
	});
});
