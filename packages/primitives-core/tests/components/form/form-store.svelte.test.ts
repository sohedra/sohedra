// FormStore: its errors and validation mode, the fields it registers, validating them, focusing
// the first invalid one in document order, and a submit.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { FormStore } from "../../../src/components/form/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldValidityData,
	type FormErrors,
	type FormField,
	type FormValidationMode,
	type FormValues,
} from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { controlStandIn, createField } from "../../kit/kit-form.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

type MutableProps = {
	errors: FormErrors | undefined;
	validationMode: FormValidationMode | undefined;
};

/**
 * The store as Form builds it, over props the test replaces with `props.set`, on a platform whose
 * document order is `order` and which records what it focuses in `focused`.
 */
function setup(initial: Partial<MutableProps> = {}, order: object[] = []) {
	// Raw: a deep `$state` would hand the store a new proxy for every object it is given.
	let errors = $state.raw(initial.errors);
	let validationMode = $state.raw(initial.validationMode);
	const props = {
		get errors() {
			return errors;
		},
		get validationMode() {
			return validationMode;
		},
		set(next: Partial<MutableProps>) {
			if ("errors" in next) {
				errors = next.errors;
			}
			if ("validationMode" in next) {
				validationMode = next.validationMode;
			}
		},
	};
	const focused: object[] = [];
	const platform = createFakePlatform({
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
		focus: { focus: (control) => focused.push(control) },
	});
	const store = new FormStore(() => props, { platform });
	return { store, props, focused };
}

/** A field as the form sees it: valid unless `options.valid` says otherwise, `setValid` changes it. */
function formField(
	name: string | undefined,
	options: { valid?: boolean | null; control?: object | null; value?: unknown } = {},
) {
	const s = $state<{ valid: boolean | null }>({
		valid: options.valid === undefined ? true : options.valid,
	});
	const field = {
		name,
		get combinedValidityData(): FieldValidityData {
			return {
				state: { ...DEFAULT_VALIDITY_STATE, valid: s.valid },
				error: "",
				errors: [],
				value: null,
				initialValue: null,
			};
		},
		controlElement: options.control ?? null,
		validate: vi.fn(),
		getValue: () => options.value,
		setValid(valid: boolean | null) {
			s.valid = valid;
		},
	} satisfies FormField & { setValid(valid: boolean | null): void };
	return field;
}

describe("FormStore", () => {
	it("defaults to onSubmit validation and no errors", () => {
		const { store } = setup();
		expect(store.isNull).toBe(false);
		expect(store.validationMode).toBe("onSubmit");
		expect(store.errors).toEqual({});
		expect(store.submitCount).toBe(0);
		expect(store.element).toBe(null);
	});

	it("follows the validationMode prop", () => {
		const { store, props } = setup({ validationMode: "onBlur" });
		expect(store.validationMode).toBe("onBlur");
		props.set({ validationMode: "onChange" });
		expect(store.validationMode).toBe("onChange");
	});

	describe("errors", () => {
		it("clears one own property, and a new errors prop value replaces the cleared copy", () => {
			const { store, props } = setup({ errors: { a: "A", b: "B" } });

			store.clearErrors("a");
			expect(store.errors).toEqual({ b: "B" });
			store.clearErrors(undefined);
			store.clearErrors("missing");
			expect(store.errors).toEqual({ b: "B" });

			props.set({ errors: { a: "A2" } });
			expect(store.errors).toEqual({ a: "A2" });
		});

		it("keeps a cleared error cleared when the same errors object is provided again", () => {
			const errors = { a: "A" };
			const { store, props } = setup({ errors });

			store.clearErrors("a");
			props.set({ errors });
			expect(store.errors).toEqual({});
		});

		it("ignores inherited properties", () => {
			const { store } = setup({ errors: Object.create({ a: "A" }) as FormErrors });
			store.clearErrors("a");
			expect(Object.hasOwn(store.errors, "a")).toBe(false);
		});
	});

	describe("fields", () => {
		it("collects the values of named fields as plain snapshots, the later field winning", () => {
			const { store } = setup();
			const list = $state(["a", "b"]);
			store.registerField(formField("tags", { value: list }));
			store.registerField(formField(undefined, { value: "ignored" }));
			store.registerField(formField("name", { value: "first" }));
			const unregister = store.registerField(formField("name", { value: "second" }));

			const values = store.getValues();
			expect(values).toEqual({ tags: ["a", "b"], name: "second" });
			// Not the `$state` proxy: it clones, and changing it doesn't touch the source.
			expect(() => structuredClone(values)).not.toThrow();
			(values.tags as string[]).push("c");
			expect(list).toEqual(["a", "b"]);

			unregister();
			expect(store.getValues()).toEqual({ tags: ["a", "b"], name: "first" });
		});

		it("validates every field, or the first field with a name", () => {
			const { store } = setup();
			const a = formField("a");
			const b1 = formField("b");
			const b2 = formField("b");
			[a, b1, b2].forEach((field) => store.registerField(field));

			store.validate("b");
			expect(a.validate).not.toHaveBeenCalled();
			expect(b1.validate).toHaveBeenCalledTimes(1);
			expect(b2.validate).not.toHaveBeenCalled();

			store.validate();
			expect(a.validate).toHaveBeenCalledTimes(1);
			expect(b1.validate).toHaveBeenCalledTimes(2);
			expect(b2.validate).toHaveBeenCalledTimes(1);
		});
	});

	describe("submit", () => {
		it("counts, validates, and lets a valid form through", () => {
			const { store, focused } = setup();
			const field = formField("a", { valid: null });
			store.registerField(field);

			expect(store.submit()).toBe(true);
			expect(store.submitCount).toBe(1);
			expect(field.validate).toHaveBeenCalledTimes(1);
			expect(focused).toEqual([]);
		});

		it("blocks while a field is invalid and focuses the first invalid control in document order", () => {
			const first = element("first");
			const second = element("second");
			const { store, focused } = setup({}, [first, second]);
			// Registered in reverse document order.
			store.registerField(formField("b", { valid: false, control: second }));
			store.registerField(formField("a", { valid: false, control: first }));
			store.registerField(formField("c", { valid: true, control: element("valid") }));

			expect(store.submit()).toBe(false);
			expect(focused).toEqual([first]);
		});

		it("blocks for an invalid field without a control", () => {
			const { store, focused } = setup();
			store.registerField(formField("a", { valid: false }));

			expect(store.submit()).toBe(false);
			expect(focused).toEqual([]);
		});

		it("focuses the first invalid field once when errors arrive after a submit went through", () => {
			const control = element("a");
			const { store, props, focused } = setup({}, [control]);
			const field = formField("a", { control });
			store.registerField(field);

			root(() => store.connect());
			flushSync();
			// Errors without a submit don't move focus.
			props.set({ errors: { a: "A" } });
			field.setValid(false);
			flushSync();
			expect(focused).toEqual([]);

			props.set({ errors: {} });
			field.setValid(true);
			flushSync();
			expect(store.submit()).toBe(true);

			props.set({ errors: { a: "server" } });
			field.setValid(false);
			flushSync();
			expect(focused).toEqual([control]);

			props.set({ errors: { a: "again" } });
			flushSync();
			expect(focused).toEqual([control]);
		});

		it("still focuses the errors that arrive after the app emptied the old ones", () => {
			const control = element("a");
			const { store, props, focused } = setup({}, [control]);
			const field = formField("a", { control });
			store.registerField(field);
			root(() => store.connect());
			flushSync();
			expect(store.submit()).toBe(true);

			props.set({ errors: {} });
			flushSync();
			props.set({ errors: { a: "server" } });
			field.setValid(false);
			flushSync();
			expect(focused).toEqual([control]);
		});

		it.each([
			{ change: "the user changed the field they are in", focusedField: true, expected: 0 },
			{ change: "the app changed a value", focusedField: false, expected: 1 },
		])(
			"focuses $expected controls for errors that arrive after $change",
			({ focusedField, expected }) => {
				const control = element("a");
				const { store, props, focused } = setup({}, [control]);
				const field = formField("a", { control });
				store.registerField(field);
				root(() => store.connect());
				flushSync();
				expect(store.submit()).toBe(true);

				store.valueChanged({ focused: focusedField });
				props.set({ errors: { a: "server" } });
				field.setValid(false);
				flushSync();
				expect(focused).toHaveLength(expected);
			},
		);
	});

	describe("submit with the app's errors", () => {
		/** Two real fields in the form, "b" with the server's error. */
		function withServerError() {
			const { store, props } = setup({ errors: { b: "Must be after a" } });
			const a = createField({ props: { name: "a" }, deps: { form: store }, connect: true });
			const b = createField({ props: { name: "b" }, deps: { form: store }, connect: true });
			a.field.registerControl({}, controlStandIn({ name: "a" }));
			b.field.registerControl({}, controlStandIn({ name: "b" }));
			flushSync();
			return { store, props, a: a.field, b: b.field };
		}

		it("stays blocked while no value changed", () => {
			const { store } = withServerError();
			expect(store.submit()).toBe(false);
			expect(store.submit()).toBe(false);
			expect(store.errors).toEqual({ b: "Must be after a" });
		});

		it("goes through once another field changed, and drops the errors it was sent for", () => {
			const { store, props, a, b } = withServerError();
			a.valueChanged("earlier", true);
			expect(b.invalid).toBe(true);
			expect(store.submit()).toBe(true);
			expect(b.invalid).toBe(false);

			// The next answer is about the values just sent.
			props.set({ errors: { b: "Still wrong" } });
			flushSync();
			expect(b.invalid).toBe(true);
			expect(store.submit()).toBe(false);
		});

		it("keeps the errors when another field blocks the submit", () => {
			const { store, a, b } = withServerError();
			a.valueChanged("earlier", true);
			store.registerField(formField("c", { valid: false }));
			expect(store.submit()).toBe(false);
			expect(b.invalid).toBe(true);
		});
	});

	describe("requestSubmit", () => {
		it("hands the values of a valid form to onFormSubmit, and none of an invalid one", () => {
			const onFormSubmit = vi.fn(
				(_values: FormValues, _details: { reason: string; event: unknown }) => {},
			);
			const store = new FormStore(
				() => ({ errors: undefined, validationMode: undefined, onFormSubmit }),
				{ platform: createFakePlatform() },
			);
			const field = formField("a", { valid: false, value: "x" });
			store.registerField(field);
			const cause = event();

			const asked = vi.fn();
			store.events.on("submit", asked);
			store.requestSubmit(cause);
			expect(asked).toHaveBeenCalledWith(cause);
			expect(store.submitCount).toBe(1);
			expect(onFormSubmit).not.toHaveBeenCalled();

			field.setValid(true);
			store.requestSubmit(cause);
			expect(onFormSubmit).toHaveBeenCalledTimes(1);
			expect(onFormSubmit.mock.calls[0]![0]).toEqual({ a: "x" });
			expect(onFormSubmit.mock.calls[0]![1]).toMatchObject({ reason: "none", event: cause });
		});
	});

	describe("submitOnKey", () => {
		it("submits unless the first submit button in the document is disabled", () => {
			const [first, second] = [element("first"), element("second")];
			const { store } = setup({}, [first, second]);
			const event = {};
			store.submitOnKey(event);
			expect(store.submitCount).toBe(1);

			let isDisabled = true;
			const releaseSecond = store.registerSubmitButton(second, () => isDisabled);
			store.submitOnKey(event);
			expect(store.submitCount).toBe(1);

			const releaseFirst = store.registerSubmitButton(first, () => false);
			store.submitOnKey(event);
			expect(store.submitCount).toBe(2);
			releaseFirst();
			store.submitOnKey(event);
			expect(store.submitCount).toBe(2);
			store.registerSubmitButton(first, () => true);
			isDisabled = false;
			store.submitOnKey(event);
			expect(store.submitCount).toBe(2);
			releaseSecond();
			store.submitOnKey(event);
			expect(store.submitCount).toBe(2);
		});
	});

	describe("reset", () => {
		it("tells the controls", () => {
			const { store } = setup();
			const control = vi.fn();
			store.events.on("reset", control);
			store.reset();
			expect(control).toHaveBeenCalledTimes(1);
		});
	});

	describe("a field that isn't submittable", () => {
		it("is neither validated, nor focused when invalid, nor part of the values", () => {
			const control = element("barred");
			const { store, focused } = setup({}, [control]);
			const barred = Object.assign(formField("barred", { valid: false, control, value: "x" }), {
				isSubmittable: () => false,
			});
			const sent = formField("sent", { value: "y" });
			store.registerField(barred);
			store.registerField(sent);

			expect(store.submit()).toBe(true);
			expect(barred.validate).not.toHaveBeenCalled();
			expect(sent.validate).toHaveBeenCalledTimes(1);
			expect(focused).toEqual([]);
			expect(store.getValues()).toEqual({ sent: "y" });
		});
	});
});
