// Form's focus on server errors: the first invalid field after a submit, and no move otherwise.
import { describe, expect, it } from "vitest";

import { createRenderer, fireEvent, screen } from "../../shim/index.js";
import { change } from "../field/field-test-utils.js";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";

const submitButton = () => screen.getByRole("button", { name: "Submit" });

describe("Form (Sohedra)", () => {
	const { render } = createRenderer();

	describe("server errors", () => {
		const fields: FieldSpec[] = ["first", "second"].map((name) => ({
			root: { name },
			controls: [{ props: { "data-testid": name } }],
			error: { testid: `${name}-error` },
		}));

		it("focuses the first invalid field in document order when errors arrive after a submit", async () => {
			const { setProps } = await render(FormFields, { fields, form: { onFormSubmit: () => {} } });

			fireEvent.click(submitButton());
			expect(document.body).toHaveFocus();

			await setProps({ form: { onFormSubmit: () => {}, errors: { second: "S", first: "F" } } });

			expect(screen.getByTestId("first")).toHaveFocus();
			expect(screen.getByTestId("first-error")).toHaveTextContent("F");
		});

		it("doesn't move focus for errors that arrive without a submit, or a second time", async () => {
			const { setProps } = await render(FormFields, { fields, form: { onFormSubmit: () => {} } });

			await setProps({ form: { onFormSubmit: () => {}, errors: { second: "S" } } });
			expect(document.body).toHaveFocus();
			expect(screen.getByTestId("second-error")).toHaveTextContent("S");

			fireEvent.click(submitButton());
			// Blocked: the server error keeps the field invalid, so the submit focuses it itself.
			expect(screen.getByTestId("second")).toHaveFocus();
			screen.getByTestId("second").blur();

			await setProps({ form: { onFormSubmit: () => {}, errors: { first: "F" } } });
			expect(document.body).toHaveFocus();
		});

		it("keeps errors cleared by typing until a new errors value arrives", async () => {
			// A null-prototype object: the shim's `$state` props would wrap a plain one in a new proxy
			// on every `setProps`, which is a new value.
			const errors = Object.assign(Object.create(null), { first: "F" }) as Record<string, string>;
			const { setProps } = await render(FormFields, {
				fields,
				form: { errors, onFormSubmit: () => {} },
			});

			change(screen.getByTestId("first"), "x");
			expect(screen.queryByTestId("first-error")).toBe(null);

			// The same object again: not a new value, the cleared error stays cleared.
			await setProps({ form: { errors, onFormSubmit: () => {} } });
			expect(screen.queryByTestId("first-error")).toBe(null);

			await setProps({ form: { errors: { first: "F" }, onFormSubmit: () => {} } });
			expect(screen.getByTestId("first-error")).toHaveTextContent("F");
		});
	});
});
