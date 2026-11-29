// What only Svelte has on Form: validate() through bind:this, and a use:enhance-style submit
// listener on the rendered form, attached before or after Form's capture-phase submit blocker.
import {
	DEFAULT_VALIDITY_STATE,
	type FieldValidityData,
	type FormField,
	type FormView,
} from "@sohedra/primitives-core/foundation/form";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import FormEnhanced from "./fixtures/form-enhanced.svelte";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";
import FormListenerFirst from "./fixtures/form-listener-first.svelte";

/** A field the test registers with Form's store itself, valid while `valid()` says so. */
function standInField(valid: () => boolean): FormField<WebTypes> {
	return {
		name: "email",
		get combinedValidityData(): FieldValidityData {
			return {
				state: { ...DEFAULT_VALIDITY_STATE, valid: valid() },
				error: "",
				errors: [],
				value: null,
				initialValue: null,
			};
		},
		controlElement: null,
		validate: vi.fn(),
		getValue: () => "a@example.com",
	};
}

describe("Form", () => {
	describe("validate() through bind:this", () => {
		it("validates every field, or only the named one", async () => {
			const first = vi.fn(() => "first error");
			const second = vi.fn(() => "second error");
			const screen = await render(FormFields, {
				fields: [
					{ root: { name: "first", validate: first }, error: { testid: "first-error" } },
					{ root: { name: "second", validate: second }, error: { testid: "second-error" } },
				],
			});
			const firstError = screen.getByTestId("first-error");

			screen.component.validate("second");
			await expect.element(screen.getByTestId("second-error")).toHaveTextContent("second error");
			expect(first).not.toHaveBeenCalled();
			expect(second).toHaveBeenCalledTimes(1);
			expect(firstError.query()).toBe(null);

			screen.component.validate("missing");
			expect(first).not.toHaveBeenCalled();
			expect(second).toHaveBeenCalledTimes(1);

			screen.component.validate();
			await expect.element(firstError).toHaveTextContent("first error");
			expect(first).toHaveBeenCalledTimes(1);
			expect(second).toHaveBeenCalledTimes(2);
		});

		it("validates a NumberField's field with the rest", async () => {
			const screen = await render(FormFields, {
				fields: [
					{
						root: { name: "username" },
						controls: [{ props: { defaultValue: "", required: true } }],
						error: {},
					},
					{
						root: { name: "quantity", validate: () => "error" },
						controls: [{ kind: "number-field", props: { defaultValue: 5 } }],
						error: {},
					},
				],
			});
			const errors = screen.getByTestId("error");
			expect(errors.query()).toBe(null);

			screen.component.validate();

			await expect.poll(() => errors.elements().length).toBe(2);
		});

		it("validates only a NumberField's field when given its name", async () => {
			const screen = await render(FormFields, {
				fields: [
					{
						root: { name: "username" },
						controls: [{ props: { defaultValue: "", required: true } }],
						error: {},
					},
					{
						root: { name: "quantity", validate: () => "number field error" },
						controls: [{ kind: "number-field", props: { defaultValue: 5 } }],
						error: {},
					},
				],
			});
			const errors = screen.getByTestId("error");
			expect(errors.query()).toBe(null);

			screen.component.validate("quantity");

			await expect.element(errors).toHaveTextContent("number field error");
			expect(errors.elements()).toHaveLength(1);
		});

		it("reaches only the current registration after its name, id and control change", async () => {
			const initialValidate = vi.fn(() => null);
			const renamedValidate = vi.fn(() => null);
			const replacementValidate = vi.fn(() => null);
			const fieldFor = (step: number): FieldSpec[] => {
				if (step === 2) {
					return [];
				}
				let validate = initialValidate;
				if (step === 1) {
					validate = renamedValidate;
				} else if (step > 1) {
					validate = replacementValidate;
				}
				return [
					{
						key: step,
						root: { name: step === 0 ? "initial" : "current", validate },
						controls: [{ props: { id: `control-${step}` } }],
					},
				];
			};
			const screen = await render(FormFields, { fields: fieldFor(0) });

			await screen.rerender({ fields: fieldFor(1) });
			screen.component.validate("initial");
			screen.component.validate("current");

			expect(initialValidate).not.toHaveBeenCalled();
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await screen.rerender({ fields: fieldFor(2) });
			screen.component.validate("current");
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await screen.rerender({ fields: fieldFor(3) });
			screen.component.validate("current");

			expect(replacementValidate).toHaveBeenCalledTimes(1);
		});
	});

	describe("with a use:enhance-style listener added after its blocker", () => {
		it.each(["attach", "action"] as const)(
			"hides an invalid submit from the listener (%s), and passes a valid one",
			async (mode) => {
				// Returns whether the submit was still going ahead when the listener ran.
				const onEnhancedSubmit = vi.fn((event: SubmitEvent) => !event.defaultPrevented);
				const screen = await render(FormEnhanced, { mode, onEnhancedSubmit });
				const email = screen.getByRole("textbox", { name: "Email" });
				const submit = screen.getByRole("button", { name: "Submit" });

				await userEvent.click(submit);

				await expect.element(email).toHaveFocus();
				expect(onEnhancedSubmit).not.toHaveBeenCalled();
				await expect.element(screen.getByTestId("error")).toBeInTheDocument();

				await userEvent.type(email, "a@example.com");
				await userEvent.click(submit);

				expect(onEnhancedSubmit).toHaveBeenCalledTimes(1);
				expect(onEnhancedSubmit.mock.results.at(-1)?.value).toBe(true);
			},
		);

		it("stops an invalid submit before capture listeners on the form added later", async () => {
			const onEnhancedSubmit = vi.fn();
			const screen = await render(FormEnhanced, { onEnhancedSubmit });
			const later = vi.fn();
			screen.container.querySelector("form")!.addEventListener("submit", later, { capture: true });

			await userEvent.click(screen.getByRole("button", { name: "Submit" }));

			expect(later).not.toHaveBeenCalled();
			expect(onEnhancedSubmit).not.toHaveBeenCalled();
		});
	});

	describe("with a submit listener added before its blocker", () => {
		/** The form, Form's store and the listener, which returns whether the submit was still going ahead. */
		async function setup() {
			const enhance = vi.fn((event: SubmitEvent) => {
				const goingAhead = !event.defaultPrevented;
				event.preventDefault();
				return goingAhead;
			});
			let store: FormView<WebTypes> | undefined;
			const screen = await render(FormListenerFirst, {
				enhance,
				onStore: (value: FormView<WebTypes>) => (store = value),
			});
			return {
				screen,
				store: store!,
				enhance,
				form: screen.container.querySelector("form")!,
				button: screen.getByRole("button", { name: "Submit" }),
			};
		}

		it("stops an invalid submit before the listener", async () => {
			const { store, enhance, button } = await setup();
			let valid = false;
			const field = standInField(() => valid);
			store.registerField(field);

			await userEvent.click(button);

			expect(field.validate).toHaveBeenCalledTimes(1);
			expect(enhance).not.toHaveBeenCalled();
			expect(store.submitCount).toBe(1);

			valid = true;
			await userEvent.click(button);

			expect(enhance).toHaveBeenCalledTimes(1);
			expect(enhance.mock.results.at(-1)?.value).toBe(true);
			expect(store.submitCount).toBe(2);
		});

		it("gives the store the form element while it is mounted", async () => {
			const { screen, form, store } = await setup();
			expect(store.element).toBe(form);
			await screen.unmount();
			expect(store.element).toBe(null);
		});
	});
});
