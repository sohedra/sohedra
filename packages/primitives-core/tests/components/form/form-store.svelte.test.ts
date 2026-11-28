// FormStore: its errors and validation mode, the fields it registers, validating them, focusing
// the first invalid one in document order, and a submit.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { FormStore, type FormStoreProps } from "../../../src/components/form/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldValidityData,
	type FormErrors,
	type FormField,
	type FormValidationMode,
} from "../../../src/foundation/form/index.js";
import { createFakePlatform, type FakePlatform } from "../../kit/kit-fake-platform.js";

type MutableProps = {
	errors: FormErrors | undefined;
	validationMode: FormValidationMode | undefined;
};

function createProps(initial: Partial<MutableProps> = {}) {
	// Raw: a deep `$state` would hand the store a new proxy for every object it is given.
	let errors = $state.raw(initial.errors);
	let validationMode = $state.raw(initial.validationMode);
	return {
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
}

// Stand-ins for opaque elements: core never touches them, it only hands them to the platform.
const element = (label: string) => ({ label });

/** A platform whose document order is `order`, recording what it focuses. */
function createDeps(order: object[] = []): FakePlatform & { focused: object[] } {
	const focused: object[] = [];
	const platform = createFakePlatform({
		order: { compare: (a, b) => order.indexOf(a) - order.indexOf(b) },
		focus: { focus: (control) => focused.push(control) },
	});
	return Object.assign(platform, { focused });
}

function createField(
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

function createStore(props: FormStoreProps, platform: FakePlatform) {
	return new FormStore(() => props, { platform });
}

describe("FormStore", () => {
	it("defaults to onSubmit validation and no errors", () => {
		const store = createStore(createProps(), createDeps());
		expect(store.isNull).toBe(false);
		expect(store.validationMode).toBe("onSubmit");
		expect(store.errors).toEqual({});
		expect(store.submitCount).toBe(0);
		expect(store.element).toBe(null);
	});

	it("follows the validationMode prop", () => {
		const props = createProps({ validationMode: "onBlur" });
		const store = createStore(props, createDeps());
		expect(store.validationMode).toBe("onBlur");
		props.set({ validationMode: "onChange" });
		expect(store.validationMode).toBe("onChange");
	});

	describe("errors", () => {
		it("clears one own property, and a new errors prop value replaces the cleared copy", () => {
			const props = createProps({ errors: { a: "A", b: "B" } });
			const store = createStore(props, createDeps());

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
			const props = createProps({ errors });
			const store = createStore(props, createDeps());

			store.clearErrors("a");
			props.set({ errors });
			expect(store.errors).toEqual({});
		});

		it("ignores inherited properties", () => {
			const store = createStore(createProps({ errors: Object.create({ a: "A" }) }), createDeps());
			store.clearErrors("a");
			expect(Object.hasOwn(store.errors, "a")).toBe(false);
		});
	});

	describe("fields", () => {
		it("collects the values of named fields as plain snapshots, the later field winning", () => {
			const store = createStore(createProps(), createDeps());
			const list = $state(["a", "b"]);
			store.registerField(createField("tags", { value: list }));
			store.registerField(createField(undefined, { value: "ignored" }));
			store.registerField(createField("name", { value: "first" }));
			const unregister = store.registerField(createField("name", { value: "second" }));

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
			const store = createStore(createProps(), createDeps());
			const a = createField("a");
			const b1 = createField("b");
			const b2 = createField("b");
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
			const deps = createDeps();
			const store = createStore(createProps(), deps);
			const field = createField("a", { valid: null });
			store.registerField(field);

			expect(store.submit()).toBe(true);
			expect(store.submitCount).toBe(1);
			expect(field.validate).toHaveBeenCalledTimes(1);
			expect(deps.focused).toEqual([]);
		});

		it("blocks while a field is invalid and focuses the first invalid control in document order", () => {
			const first = element("first");
			const second = element("second");
			const deps = createDeps([first, second]);
			const store = createStore(createProps(), deps);
			// Registered in reverse document order.
			store.registerField(createField("b", { valid: false, control: second }));
			store.registerField(createField("a", { valid: false, control: first }));
			store.registerField(createField("c", { valid: true, control: element("valid") }));

			expect(store.submit()).toBe(false);
			expect(deps.focused).toEqual([first]);
		});

		it("blocks for an invalid field without a control", () => {
			const deps = createDeps();
			const store = createStore(createProps(), deps);
			store.registerField(createField("a", { valid: false }));

			expect(store.submit()).toBe(false);
			expect(deps.focused).toEqual([]);
		});

		it("focuses the first invalid field once when errors arrive after a submit went through", () => {
			const control = element("a");
			const deps = createDeps([control]);
			const props = createProps();
			const store = createStore(props, deps);
			const field = createField("a", { control });
			store.registerField(field);

			const cleanup = $effect.root(() => store.connect());
			try {
				flushSync();
				// Errors without a submit don't move focus.
				props.set({ errors: { a: "A" } });
				field.setValid(false);
				flushSync();
				expect(deps.focused).toEqual([]);

				props.set({ errors: {} });
				field.setValid(true);
				flushSync();
				expect(store.submit()).toBe(true);

				props.set({ errors: { a: "server" } });
				field.setValid(false);
				flushSync();
				expect(deps.focused).toEqual([control]);

				props.set({ errors: { a: "again" } });
				flushSync();
				expect(deps.focused).toEqual([control]);
			} finally {
				cleanup();
			}
		});
	});
});

describe("FormStore: a field that isn't submittable", () => {
	it("is neither validated, nor focused when invalid, nor part of the values", () => {
		const control = element("barred");
		const platform = createDeps([control]);
		const store = createStore(createProps(), platform);
		const barred = Object.assign(createField("barred", { valid: false, control, value: "x" }), {
			isSubmittable: () => false,
		});
		const sent = createField("sent", { value: "y" });
		store.registerField(barred);
		store.registerField(sent);

		expect(store.submit()).toBe(true);
		expect(barred.validate).not.toHaveBeenCalled();
		expect(sent.validate).toHaveBeenCalledTimes(1);
		expect(platform.focused).toEqual([]);
		expect(store.getValues()).toEqual({ sent: "y" });
	});
});
