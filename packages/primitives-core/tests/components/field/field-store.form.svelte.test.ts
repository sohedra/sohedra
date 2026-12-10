// FieldStore in a form: the mode and errors it takes from its form, validation on change and the
// form error it clears, its registration with the form, and what the form would submit.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { controlStandIn, createField, type FieldOptions } from "../../kit/kit-form.svelte.js";

/** The store as Field.Root builds it, in a form stand-in; connected when `options.connect`. */
function setup(options: FieldOptions = {}) {
	return createField(options);
}

describe("FieldStore", () => {
	describe("in a form", () => {
		it("takes validationMode from its prop, else from the form", () => {
			const { props, field, formState } = setup({ form: { validationMode: "onBlur" } });
			expect(field.validationMode).toBe("onBlur");
			formState.validationMode = "onChange";
			expect(field.validationMode).toBe("onChange");
			props.validationMode = "onSubmit";
			expect(field.validationMode).toBe("onSubmit");
		});

		it("stays invalid through a form error for its name, even while disabled", () => {
			const { props, field, formState } = setup({
				props: { name: "email", disabled: true },
				form: { errors: { email: "Taken" } },
			});
			expect(field.invalid).toBe(true);
			expect(field.valid).toBe(false);
			formState.errors = { email: [] };
			expect(field.invalid).toBe(false);
			formState.errors = { email: ["Taken"] };
			expect(field.invalid).toBe(true);
			props.name = "other";
			expect(field.invalid).toBe(false);
		});

		it("passes the value and the form's values to validate", async () => {
			const validate = vi.fn(() => null);
			const { field } = setup({ props: { validate } });
			await field.commit("x");
			expect(validate).toHaveBeenCalledWith("x", { other: 1 });
		});
	});

	describe("valueChanged", () => {
		it("validates on change, then clears the form error for its name", () => {
			const { log, field, form } = setup({
				props: {
					name: "email",
					validationMode: "onChange",
					validate: () => {
						log.push("validate");
						return null;
					},
				},
				form: { errors: { email: "Taken" } },
			});
			field.valueChanged("a", true);
			expect(log).toEqual(["clearCustomError", "validate", "clearErrors:email"]);
			expect(form.clearErrors).toHaveBeenCalledWith("email");
			expect(field.validityData.state.valid).toBe(true);
		});

		it("revalidates while the form error still makes the field invalid", () => {
			const validate = vi.fn(() => null);
			const { field, log, formState } = setup({
				props: { name: "email", validate },
				form: { errors: { email: "Taken" } },
			});
			expect(field.valid).toBe(false);
			field.valueChanged("fixed", true);
			// The revalidation saw the field invalid and cleared it before the form error went away.
			expect(log).toEqual(["clearCustomError", "clearErrors:email"]);
			expect(field.validityData.state.valid).toBe(true);
			expect(field.validityData.value).toBe("fixed");
			expect(validate).not.toHaveBeenCalled();
			expect(formState.errors).toEqual({});
		});

		it("validates on change once a form in onSubmit mode was submitted", () => {
			const validate = vi.fn(() => null);
			const { field, formState } = setup({ props: { validate } });
			expect(field.shouldValidateOnChange()).toBe(false);
			field.valueChanged("a", true);
			expect(validate).not.toHaveBeenCalled();

			formState.submitCount = 1;
			expect(field.shouldValidateOnChange()).toBe(true);
			field.valueChanged("b", true);
			expect(validate).toHaveBeenCalledWith("b", { other: 1 });
		});

		it("validates on change only in onChange mode otherwise", () => {
			const { props, field, formState } = setup({ props: { validationMode: "onBlur" } });
			formState.submitCount = 3;
			expect(field.shouldValidateOnChange()).toBe(false);
			props.validationMode = "onChange";
			expect(field.shouldValidateOnChange()).toBe(true);
		});
	});

	describe("registration", () => {
		it("registers with the form only while an enabled control is attached", () => {
			const { field, form, registered, unregister } = setup({ connect: true });
			expect(form.registerField).not.toHaveBeenCalled();

			const control = controlStandIn({ value: "a" });
			const release = field.registerControl({}, control);
			flushSync();
			expect(form.registerField).toHaveBeenCalledOnce();
			expect(registered.has(field)).toBe(true);

			// A value change keeps the registration.
			control.value = "b";
			flushSync();
			expect(form.registerField).toHaveBeenCalledOnce();

			control.disabled = true;
			flushSync();
			expect(unregister).toHaveBeenCalledOnce();
			expect(registered.size).toBe(0);

			control.disabled = false;
			flushSync();
			expect(form.registerField).toHaveBeenCalledTimes(2);

			release();
			flushSync();
			expect(unregister).toHaveBeenCalledTimes(2);
			expect(registered.size).toBe(0);
		});

		it("unregisters from the form when destroyed", () => {
			const { field, registered, disconnect } = setup({ connect: true });
			field.registerControl({}, controlStandIn());
			flushSync();
			expect(registered.size).toBe(1);
			disconnect();
			expect(registered.size).toBe(0);
		});

		it("registers with its form only while the active control is a form field", () => {
			const { field, form } = setup({ connect: true });
			const group = controlStandIn({ value: [], formField: false });
			field.registerControl(group, group);
			flushSync();
			expect(form.registerField).not.toHaveBeenCalled();

			group.formField = true;
			flushSync();
			expect(form.registerField).toHaveBeenCalledTimes(1);
		});
	});

	describe("submission", () => {
		it("lists the values of the inputs a form would submit", () => {
			const { field, source } = setup();
			const group = controlStandIn({ value: [] });
			const inputA = {} as HTMLInputElement;
			const inputB = {} as HTMLInputElement;
			field.registerInput(group, inputA, { value: "a" });
			field.registerInput(group, inputB, { value: "b" });
			field.registerInput(group, {} as HTMLInputElement);

			expect([...field.submittedInputValues(group)]).toEqual(["a", "b"]);
			Object.assign(source, { isSubmittable: (input: object) => input === inputB });
			expect([...field.submittedInputValues(group)]).toEqual(["b"]);
		});

		it("submits the control's form value, and compares values with its sameValue", () => {
			const { field } = setup({ connect: true });
			const group = controlStandIn({
				value: ["a"],
				getFormValue: () => ["form"],
				sameValue: (a, b) => JSON.stringify(a) === JSON.stringify(b),
			});
			field.registerControl(group, group);
			flushSync();

			expect(field.getValue()).toEqual(["form"]);
			field.valueChanged(["a"], false);
			expect(field.dirty).toBe(false);
			field.valueChanged(["a", "b"], false);
			expect(field.dirty).toBe(true);
		});

		it("is not submittable while the validity source says the platform bars every input", () => {
			const { field, source } = setup();
			expect(field.isSubmittable()).toBe(true);
			let barred = true;
			Object.assign(source, { isDisabled: () => barred });
			expect(field.isSubmittable()).toBe(false);
			barred = false;
			expect(field.isSubmittable()).toBe(true);
		});
	});
});
