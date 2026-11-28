// FieldStore: a control's value changes and their validation, a form reset, the native inputs it
// registers and a group's registrations.
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FieldStore, type FieldStoreProps } from "../../../src/components/field/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldControlRegistration,
	type FieldsetView as FieldsetContextValue,
	type FormErrors,
	type FormField,
	type FormValidationMode,
	type FormView as FormContextValue,
	type NativeValidity,
	NULL_FIELDSET,
	type ValiditySource,
} from "../../../src/foundation/form/index.js";
import { createFakePlatform, type FakeScheduler } from "../../kit/kit-fake-platform.js";

type MutableProps = { -readonly [K in keyof FieldStoreProps]: FieldStoreProps[K] };

function createProps(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		disabled: undefined,
		name: undefined,
		validate: undefined,
		validationMode: undefined,
		validationDebounceTime: undefined,
		invalid: undefined,
		dirty: undefined,
		touched: undefined,
		...initial,
	});
	return props;
}

/** A Form stub: reactive errors/mode/submitCount, and spies recording the field's calls. */
function createForm(initial: { errors?: FormErrors; validationMode?: FormValidationMode } = {}) {
	const s = $state({
		errors: initial.errors ?? ({} as FormErrors),
		validationMode: initial.validationMode ?? ("onSubmit" as FormValidationMode),
		submitCount: 0,
	});
	const log: string[] = [];
	const registered = new Set<FormField>();
	const unregister = vi.fn();
	const form = {
		isNull: false,
		get errors() {
			return s.errors;
		},
		get validationMode() {
			return s.validationMode;
		},
		get submitCount() {
			return s.submitCount;
		},
		element: null,
		clearErrors: vi.fn((name: string | undefined) => {
			log.push(`clearErrors:${name}`);
			if (name && Object.hasOwn(s.errors, name)) {
				const { [name]: _removed, ...rest } = s.errors;
				s.errors = rest;
			}
		}),
		registerField: vi.fn((field: FormField) => {
			registered.add(field);
			return () => {
				registered.delete(field);
				unregister(field);
			};
		}),
		getValues: vi.fn(() => ({ other: 1 })),
	} satisfies FormContextValue;
	return { form, s, log, registered, unregister };
}

/** A validity source for one always-valid input, logging custom-error calls. */
function createSource(log: string[] = []) {
	const valid: NativeValidity = {
		state: { ...DEFAULT_VALIDITY_STATE, valid: true },
		message: "",
		willValidate: true,
	};
	return {
		read: vi.fn(() => valid),
		setCustomError: vi.fn((message: string) => {
			log.push(`setCustomError:${message}`);
		}),
		clearCustomError: vi.fn(() => {
			log.push("clearCustomError");
		}),
	} satisfies ValiditySource;
}

class FakeElement {}

function createControl(initial: Partial<FieldControlRegistration> = {}) {
	const control = $state<{ -readonly [K in keyof FieldControlRegistration]: unknown }>({
		value: "",
		name: undefined,
		filled: false,
		disabled: false,
		element: null,
		...initial,
	});
	return control as FieldControlRegistration & { value: unknown; disabled: boolean; name?: string };
}

function setup(
	options: {
		props?: Partial<MutableProps>;
		form?: Parameters<typeof createForm>[0];
		fieldset?: { disabled: boolean };
	} = {},
) {
	const props = createProps(options.props);
	const formStub = createForm(options.form);
	const source = createSource(formStub.log);
	const platform = createFakePlatform();
	scheduler = platform.scheduler;
	const field = new FieldStore(() => props, {
		fieldset: (options.fieldset ?? NULL_FIELDSET) as FieldsetContextValue,
		form: formStub.form,
		validitySource: source,
		platform,
	});
	return { props, field, source, ...formStub };
}

// Debounced validation runs on the fake platform's clock, which the tests step.
let scheduler: FakeScheduler;

const roots: (() => void)[] = [];
function connect(field: FieldStore) {
	roots.push($effect.root(() => field.connect()));
	flushSync();
}

afterEach(() => {
	roots.splice(0).forEach((cleanup) => cleanup());
});

describe("FieldStore: valueChanged", () => {
	it("updates dirty against the initial value without validating", () => {
		const validate = vi.fn(() => null);
		const { field, form } = setup({ props: { validate, validationMode: "onChange" } });
		connect(field);
		field.attachControl({}, createControl({ value: "x" }));
		flushSync();
		field.valueChanged("y", false);
		expect(field.dirty).toBe(true);
		field.valueChanged("x", false);
		expect(field.dirty).toBe(false);
		expect(validate).not.toHaveBeenCalled();
		expect(form.clearErrors).not.toHaveBeenCalled();
	});

	it("compares with an empty string while there is no initial value", () => {
		const { field } = setup();
		field.valueChanged("", false);
		expect(field.dirty).toBe(false);
		field.valueChanged("a", false);
		expect(field.dirty).toBe(true);
	});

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

	it("revalidates while the form error still makes the field invalid (I2)", () => {
		const validate = vi.fn(() => null);
		const { field, log, s } = setup({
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
		expect(s.errors).toEqual({});
	});

	it("validates on change once a form in onSubmit mode was submitted", () => {
		const validate = vi.fn(() => null);
		const { field, s } = setup({ props: { validate } });
		expect(field.shouldValidateOnChange()).toBe(false);
		field.valueChanged("a", true);
		expect(validate).not.toHaveBeenCalled();

		s.submitCount = 1;
		expect(field.shouldValidateOnChange()).toBe(true);
		field.valueChanged("b", true);
		expect(validate).toHaveBeenCalledWith("b", { other: 1 });
	});

	it("validates on change only in onChange mode otherwise", () => {
		const { props, field, s } = setup({ props: { validationMode: "onBlur" } });
		s.submitCount = 3;
		expect(field.shouldValidateOnChange()).toBe(false);
		props.validationMode = "onChange";
		expect(field.shouldValidateOnChange()).toBe(true);
	});
});

describe("FieldStore: reset", () => {
	it("restores neutral validity, keeps the baseline and touched, and drops pending work", async () => {
		const validate = vi.fn(() => "Bad");
		const { field, form, source } = setup({
			props: { name: "f", validate, validationMode: "onChange", validationDebounceTime: 100 },
		});
		connect(field);
		field.attachControl({}, createControl({ value: "init" }));
		flushSync();
		await field.commit("bad");
		field.setTouched(true);
		field.valueChanged("worse", true);
		expect(field.validityData.state.valid).toBe(false);
		expect(field.markedDirty).toBe(true);
		expect(field.dirty).toBe(true);
		validate.mockClear();
		source.clearCustomError.mockClear();

		field.reset("init");
		expect(field.validityData).toEqual({
			state: DEFAULT_VALIDITY_STATE,
			error: "",
			errors: [],
			value: "init",
			initialValue: "init",
		});
		expect(field.valid).toBeNull();
		expect(field.markedDirty).toBe(false);
		expect(field.dirty).toBe(false);
		expect(field.touched).toBe(true);
		expect(form.clearErrors).toHaveBeenLastCalledWith("f");
		expect(source.clearCustomError).toHaveBeenCalledOnce();

		scheduler.advance(100);
		expect(validate).not.toHaveBeenCalled();
	});

	it("is dirty after a reset to a value other than the baseline", () => {
		const { field } = setup();
		connect(field);
		field.attachControl({}, createControl({ value: "init" }));
		flushSync();
		field.reset("other");
		expect(field.dirty).toBe(true);
	});

	it("restores markedDirty to the dirty prop", () => {
		const { field } = setup({ props: { dirty: true } });
		field.reset("");
		expect(field.markedDirty).toBe(true);
	});

	it("drops an in-flight async result", async () => {
		let resolve!: (value: string) => void;
		const validate = vi.fn(() => new Promise<string>((r) => (resolve = r)));
		const { field } = setup({ props: { validate } });
		const done = field.commit("x");
		field.reset("");
		resolve("Late");
		await done;
		expect(field.validityData.state).toBe(DEFAULT_VALIDITY_STATE);
	});
});

describe("FieldStore: inputs", () => {
	const control = () => ({
		value: "",
		name: undefined,
		filled: false,
		disabled: false,
		element: null,
	});

	it("reads only the active control's inputs, so an outgoing control doesn't count", () => {
		const { field } = setup();
		const a = control();
		const b = control();
		const inputA = {} as HTMLInputElement;
		const inputB = {} as HTMLInputElement;
		const unregisterA = field.registerInput(a, inputA);
		const unregisterB = field.registerInput(b, inputB);
		expect([...field.inputs]).toEqual([]);

		field.attachControl(a, a);
		expect([...field.inputs]).toEqual([inputA]);

		// A replacement attaches before the outgoing control tears down (an outro).
		field.attachControl(b, b);
		expect([...field.inputs]).toEqual([inputB]);

		unregisterA();
		unregisterB();
		expect([...field.inputs]).toEqual([]);
	});
});

describe("FieldStore: group registrations", () => {
	const control = (extra: Partial<FieldControlRegistration> = {}) => ({
		value: [] as unknown,
		name: undefined,
		filled: false,
		disabled: false,
		element: null,
		...extra,
	});

	it("answers the representative input's focus target", () => {
		const { field, source } = setup();
		const group = control();
		const inputA = {} as HTMLInputElement;
		const inputB = {} as HTMLInputElement;
		const rootA = new FakeElement();
		const rootB = new FakeElement();
		field.attachControl(group, group);
		field.registerInput(group, inputA, { value: "a", control: rootA });
		field.registerInput(group, inputB, { value: "b", control: rootB });

		expect(field.inputControl()).toBe(null);
		Object.assign(source, { representative: () => inputB });
		expect(field.inputControl()).toBe(rootB);
	});

	it("lists the values of the inputs a form would submit", () => {
		const { field, source } = setup();
		const group = control();
		const inputA = {} as HTMLInputElement;
		const inputB = {} as HTMLInputElement;
		field.registerInput(group, inputA, { value: "a" });
		field.registerInput(group, inputB, { value: "b" });
		field.registerInput(group, {} as HTMLInputElement);

		expect([...field.submittedInputValues(group)]).toEqual(["a", "b"]);
		Object.assign(source, { isSubmittable: (input: object) => input === inputB });
		expect([...field.submittedInputValues(group)]).toEqual(["b"]);
	});

	it("keeps a re-registered input when the earlier registration is released late", () => {
		const { field } = setup();
		const group = control();
		const input = {} as HTMLInputElement;
		field.attachControl(group, group);
		const releaseFirst = field.registerInput(group, input, { value: "a" });
		field.registerInput(group, input, { value: "b" });
		releaseFirst();
		expect([...field.submittedInputValues(group)]).toEqual(["b"]);
		expect([...field.inputs]).toEqual([input]);
	});

	it("submits the control's form value, and compares values with its sameValue", () => {
		const { field } = setup();
		const value = ["a"];
		const group = control({
			value,
			getFormValue: () => ["form"],
			sameValue: (a, b) => JSON.stringify(a) === JSON.stringify(b),
		});
		const cleanup = $effect.root(() => {
			field.connect();
		});
		field.attachControl(group, group);
		flushSync();

		expect(field.getValue()).toEqual(["form"]);
		field.valueChanged(["a"], false);
		expect(field.dirty).toBe(false);
		field.valueChanged(["a", "b"], false);
		expect(field.dirty).toBe(true);
		cleanup();
	});

	it("registers with its form only while the active control is a form field", () => {
		const { field, form } = setup();
		const state = $state({ formField: false });
		const group = {
			...control(),
			get formField() {
				return state.formField;
			},
		};
		const cleanup = $effect.root(() => {
			field.connect();
		});
		field.attachControl(group, group);
		flushSync();
		expect(form.registerField).not.toHaveBeenCalled();

		state.formField = true;
		flushSync();
		expect(form.registerField).toHaveBeenCalledTimes(1);
		cleanup();
	});
});

describe("FieldStore: isSubmittable", () => {
	it("is false while the validity source says the platform bars every input", () => {
		const { field, source } = setup();
		expect(field.isSubmittable()).toBe(true);
		let barred = true;
		Object.assign(source, { isDisabled: () => barred });
		expect(field.isSubmittable()).toBe(false);
		barred = false;
		expect(field.isSubmittable()).toBe(true);
	});
});
