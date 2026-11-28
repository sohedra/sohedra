// What only Svelte has on Form: validate() through bind:this, and a use:enhance-style submit
// listener on the rendered form, attached before or after Form's capture-phase submit blocker.
import {
	DEFAULT_VALIDITY_STATE,
	type FieldValidityData,
	type FormView as FormContextValue,
	type FormField,
} from "@sohedra/primitives-core/foundation/form";
import { flushSync, mount, unmount } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { createRenderer, fireEvent, screen } from "../../shim/index.js";
import { flushMicrotasks } from "../field/field-test-utils.js";
import FormEnhanced from "./fixtures/form-enhanced.svelte";
import FormFields, { type FieldSpec } from "./fixtures/form-fields.svelte";
import FormListenerFirst from "./fixtures/form-listener-first.svelte";

const submitButton = () => screen.getByRole("button", { name: "Submit" });

describe("<Form />", () => {
	const { render } = createRenderer();

	describe("validate() (the original's actionsRef)", () => {
		it("targets only the current registration after name, id, and control replacement", async () => {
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

			const { component, setProps } = await render(FormFields, {
				fields: fieldFor(0),
			});

			await setProps({ fields: fieldFor(1) });
			component.validate("initial");
			component.validate("current");

			expect(initialValidate).not.toHaveBeenCalled();
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await setProps({ fields: fieldFor(2) });
			component.validate("current");
			expect(renamedValidate).toHaveBeenCalledTimes(1);

			await setProps({ fields: fieldFor(3) });
			component.validate("current");

			expect(replacementValidate).toHaveBeenCalledTimes(1);
		});
	});
});

describe("Form (Sohedra)", () => {
	const { render } = createRenderer();

	// The listener-added-first ordering is pinned under "Form submit blocker", where the test
	// controls when the blocker attaches.
	describe("capture-phase submit blocking", () => {
		it.each(["attach", "action"] as const)(
			"hides an invalid submit from a use:enhance-style listener on the rendered form (%s), and passes a valid one",
			async (mode) => {
				// Returns whether the submit was still going ahead when the listener ran.
				const onEnhancedSubmit = vi.fn((event: SubmitEvent) => !event.defaultPrevented);
				const { user } = await render(FormEnhanced, { mode, onEnhancedSubmit });

				await user.click(submitButton());

				expect(onEnhancedSubmit).not.toHaveBeenCalled();
				expect(screen.getByTestId("email")).toHaveFocus();
				expect(screen.getByTestId("error")).toBeInTheDocument();

				await user.type(screen.getByTestId("email"), "a@example.com");
				await user.click(submitButton());

				expect(onEnhancedSubmit).toHaveBeenCalledTimes(1);
				expect(onEnhancedSubmit.mock.results.at(-1)?.value).toBe(true);
			},
		);

		it("stops an invalid submit before other capture listeners on the form added later", async () => {
			const onEnhancedSubmit = vi.fn();
			const { container } = await render(FormEnhanced, { onEnhancedSubmit });
			const later = vi.fn();
			container.querySelector("form")!.addEventListener("submit", later, { capture: true });

			fireEvent.click(submitButton());

			expect(later).not.toHaveBeenCalled();
			expect(onEnhancedSubmit).not.toHaveBeenCalled();
		});
	});

	describe("validate() through bind:this", () => {
		it("validates every field, or only the named one", async () => {
			const first = vi.fn(() => "first error");
			const second = vi.fn(() => "second error");
			const { component } = await render(FormFields, {
				fields: [
					{ root: { name: "first", validate: first }, error: { testid: "first-error" } },
					{ root: { name: "second", validate: second }, error: { testid: "second-error" } },
				],
			});

			component.validate("second");
			await flushMicrotasks();
			expect(first).not.toHaveBeenCalled();
			expect(second).toHaveBeenCalledTimes(1);
			expect(screen.queryByTestId("first-error")).toBe(null);
			expect(screen.getByTestId("second-error")).toHaveTextContent("second error");

			component.validate("missing");
			expect(first).not.toHaveBeenCalled();
			expect(second).toHaveBeenCalledTimes(1);

			component.validate();
			await flushMicrotasks();
			expect(first).toHaveBeenCalledTimes(1);
			expect(second).toHaveBeenCalledTimes(2);
			expect(screen.getByTestId("first-error")).toHaveTextContent("first error");
		});
	});
});

function createField(valid: () => boolean): FormField<WebTypes> {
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

describe("Form submit blocker", () => {
	const cleanups: Array<() => void> = [];
	afterEach(() => {
		for (const cleanup of cleanups.splice(0)) {
			cleanup();
		}
	});

	function setup(onFormSubmit?: (values: Record<string, unknown>) => void) {
		const container = document.body.appendChild(document.createElement("div"));
		// Added before the blocker attaches, as an enhance action attached first would be.
		// Returns whether the submit was still going ahead when it ran.
		const enhance = vi.fn((event: SubmitEvent) => {
			const goingAhead = !event.defaultPrevented;
			event.preventDefault();
			return goingAhead;
		});

		let store: FormContextValue<WebTypes> | undefined;
		const app = mount(FormListenerFirst, {
			target: container,
			props: { enhance, onFormSubmit, onStore: (value) => (store = value) },
		});
		flushSync();
		const form = container.querySelector("form")!;
		cleanups.push(() => {
			void unmount(app);
			container.remove();
		});
		return { form, store: store!, enhance, button: form.querySelector("button")! };
	}

	it("stops an invalid submit before a bubbling listener that was added first", () => {
		const { store, enhance, button } = setup();
		let valid = false;
		const field = createField(() => valid);
		store.registerField(field);

		button.click();

		expect(field.validate).toHaveBeenCalledTimes(1);
		expect(enhance).not.toHaveBeenCalled();
		expect(store.submitCount).toBe(1);

		valid = true;
		button.click();

		expect(enhance).toHaveBeenCalledTimes(1);
		expect(enhance.mock.results.at(-1)?.value).toBe(true);
		expect(store.submitCount).toBe(2);
	});

	it("exposes the form element to the store while attached", () => {
		const { form, store } = setup();
		expect(store.element).toBe(form);
		cleanups.pop()?.();
		expect(store.element).toBe(null);
	});
});
