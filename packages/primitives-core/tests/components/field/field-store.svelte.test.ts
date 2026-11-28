// FieldStore: its lenses over the props, validity, touched and dirty, the control it attaches,
// and which control holds its focused state.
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

describe("FieldStore: lenses", () => {
	it("applies the original's defaults", () => {
		const { field } = setup();
		expect(field.isNull).toBe(false);
		expect(field.state).toEqual({
			disabled: false,
			touched: false,
			dirty: false,
			valid: null,
			filled: false,
			focused: false,
		});
		expect(field.name).toBeUndefined();
		expect(field.validationMode).toBe("onSubmit");
		expect(field.validationDebounceTime).toBe(0);
		expect(field.invalid).toBe(false);
		expect(field.controlElement).toBeNull();
		expect(field.getValue()).toBeUndefined();
	});

	it("is disabled by its fieldset or its own prop", () => {
		const fieldset = $state({ disabled: false });
		const { props, field } = setup({ fieldset });
		expect(field.disabled).toBe(false);
		fieldset.disabled = true;
		expect(field.disabled).toBe(true);
		expect(field.state.disabled).toBe(true);
		fieldset.disabled = false;
		props.disabled = true;
		expect(field.disabled).toBe(true);
	});

	it("takes validationMode from its prop, else from the form", () => {
		const { props, field, s } = setup({ form: { validationMode: "onBlur" } });
		expect(field.validationMode).toBe("onBlur");
		s.validationMode = "onChange";
		expect(field.validationMode).toBe("onChange");
		props.validationMode = "onSubmit";
		expect(field.validationMode).toBe("onSubmit");
	});

	it("takes its name from its prop, else from the active control", () => {
		const { props, field } = setup();
		const control = createControl({ name: "own" });
		field.attachControl({}, control);
		expect(field.name).toBe("own");
		control.disabled = true;
		expect(field.name).toBeUndefined();
		control.disabled = false;
		props.name = "field";
		expect(field.name).toBe("field");
	});

	it("is filled when its control is, even while the control is disabled", () => {
		const { field } = setup();
		const control = createControl({ filled: true, disabled: true });
		field.attachControl({}, control);
		expect(field.filled).toBe(true);
	});

	it("exposes the active control's value and element", () => {
		const { field } = setup();
		// Not a plain object, so `$state` keeps its identity (as with a real element).
		const element = new FakeElement() as unknown as HTMLElement;
		const control = createControl({ value: "v", element });
		field.attachControl({}, control);
		expect(field.getValue()).toBe("v");
		expect(field.controlElement).toBe(element);
		control.disabled = true;
		expect(field.getValue()).toBeUndefined();
		expect(field.controlElement).toBeNull();
	});
});

describe("FieldStore: validity", () => {
	it("stays invalid through the invalid prop, even while disabled", () => {
		const { props, field } = setup({ props: { invalid: true, disabled: true } });
		expect(field.invalid).toBe(true);
		expect(field.valid).toBe(false);
		expect(field.combinedValidityData.state.valid).toBe(false);
		props.invalid = false;
		expect(field.valid).toBeNull();
	});

	it("stays invalid through a form error for its name, even while disabled", () => {
		const { props, field, s } = setup({
			props: { name: "email", disabled: true },
			form: { errors: { email: "Taken" } },
		});
		expect(field.invalid).toBe(true);
		expect(field.valid).toBe(false);
		s.errors = { email: [] };
		expect(field.invalid).toBe(false);
		s.errors = { email: ["Taken"] };
		expect(field.invalid).toBe(true);
		props.name = "other";
		expect(field.invalid).toBe(false);
	});

	it("suppresses computed validity while disabled", async () => {
		const { props, field } = setup({ props: { validate: () => "Bad" } });
		await field.commit("x");
		expect(field.validityData.state.valid).toBe(false);
		expect(field.valid).toBe(false);
		props.disabled = true;
		expect(field.valid).toBeNull();
		expect(field.state.valid).toBeNull();
		props.disabled = false;
		expect(field.valid).toBe(false);
	});

	it("combines validity data with the external invalid state", async () => {
		const { props, field } = setup();
		await field.commit("x");
		expect(field.combinedValidityData.state.valid).toBe(true);
		props.invalid = true;
		expect(field.combinedValidityData.state.valid).toBe(false);
		expect(field.combinedValidityData.value).toBe("x");
	});

	it("passes the value and the form's values to validate", async () => {
		const validate = vi.fn(() => null);
		const { field } = setup({ props: { validate } });
		await field.commit("x");
		expect(validate).toHaveBeenCalledWith("x", { other: 1 });
	});

	it("validate() marks the field dirty and validates the active control's value", () => {
		const validate = vi.fn(() => null);
		const { field, source } = setup({ props: { validate } });
		source.read.mockReturnValue({
			state: { ...DEFAULT_VALIDITY_STATE, valid: false, valueMissing: true },
			message: "Required",
			willValidate: true,
		});
		const control = createControl({ value: "" });
		field.attachControl({}, control);
		expect(field.markedDirty).toBe(false);
		field.validate();
		expect(field.markedDirty).toBe(true);
		// valueMissing now counts, since the field is marked dirty.
		expect(field.validityData.state.valueMissing).toBe(true);
		expect(field.validityData.value).toBe("");
	});

	it("validate() without a control validates the last validated value", async () => {
		const validate = vi.fn(() => null);
		const { field } = setup({ props: { validate } });
		await field.commit("last");
		field.validate();
		expect(validate).toHaveBeenLastCalledWith("last", { other: 1 });
	});

	it("hands the validator a plain snapshot of a reactive value, never the $state proxy", () => {
		let received: unknown;
		const validate = vi.fn((value: unknown) => {
			received = value;
			return null;
		});
		const { field } = setup({ props: { validate } });
		// `createControl` is `$state`, so this array is a deep proxy.
		const control = createControl({ value: ["a", "b"] });
		field.attachControl({}, control);

		field.validate();

		expect(received).toEqual(["a", "b"]);
		expect(() => structuredClone(received)).not.toThrow();
		(received as string[]).push("c");
		expect(control.value).toEqual(["a", "b"]);
	});

	it("hands the validator a class instance value itself, as the original does", () => {
		class Country {
			constructor(readonly code: string) {}
		}
		const country = new Country("US");
		let received: unknown;
		const validate = vi.fn((value: unknown) => {
			received = value;
			return null;
		});
		const { field } = setup({ props: { validate } });
		field.attachControl({}, createControl({ value: country }));

		field.validate();

		expect(received).toBe(country);
	});
});

describe("FieldStore: touched and dirty", () => {
	it("tracks touched locally, or follows the touched prop", () => {
		const { props, field } = setup();
		field.setTouched(true);
		expect(field.touched).toBe(true);
		props.touched = false;
		expect(field.touched).toBe(false);
		field.setTouched(true);
		expect(field.touched).toBe(false);
		props.touched = undefined;
		// The local value survives being controlled.
		expect(field.touched).toBe(true);
	});

	it("tracks dirty locally, or follows the dirty prop", () => {
		const { props, field } = setup();
		field.setDirty(true);
		expect(field.dirty).toBe(true);
		props.dirty = false;
		expect(field.dirty).toBe(false);
		field.setDirty(true);
		expect(field.dirty).toBe(false);
		expect(field.state.dirty).toBe(false);
	});

	it("marks dirty from the dirty prop at construction and as it changes", () => {
		const { props, field } = setup({ props: { dirty: true } });
		expect(field.markedDirty).toBe(true);
		connect(field);
		props.dirty = false;
		flushSync();
		expect(field.markedDirty).toBe(false);
		props.dirty = true;
		flushSync();
		expect(field.markedDirty).toBe(true);
		// Uncontrolled again: the last value stays.
		props.dirty = undefined;
		flushSync();
		expect(field.markedDirty).toBe(true);
	});

	it("an uncontrolled dirty change marks the field dirty for good", () => {
		const { field } = setup();
		field.valueChanged("x", false);
		expect(field.markedDirty).toBe(true);
		field.valueChanged("", false);
		expect(field.dirty).toBe(false);
		expect(field.markedDirty).toBe(true);
	});
});

describe("FieldStore: control attachment", () => {
	it("is owned by the newest attachment; a stale release is ignored", () => {
		const { field } = setup();
		const releaseA = field.attachControl({}, createControl({ name: "a" }));
		const releaseB = field.attachControl({}, createControl({ name: "b" }));
		expect(field.name).toBe("b");
		releaseA();
		expect(field.name).toBe("b");
		releaseB();
		expect(field.name).toBeUndefined();
	});

	it("captures the initial value once, from the first active control", () => {
		const { field } = setup();
		connect(field);
		const first = createControl({ value: "a" });
		const release = field.attachControl({}, first);
		flushSync();
		expect(field.validityData.initialValue).toBe("a");

		first.value = "changed";
		flushSync();
		expect(field.validityData.initialValue).toBe("a");

		release();
		flushSync();
		field.attachControl({}, createControl({ value: "b" }));
		flushSync();
		expect(field.validityData.initialValue).toBe("a");
	});

	it("does not capture the initial value from a disabled control", () => {
		const { field } = setup();
		connect(field);
		const control = createControl({ value: "a", disabled: true });
		field.attachControl({}, control);
		flushSync();
		expect(field.validityData.initialValue).toBeNull();
		control.value = "b";
		control.disabled = false;
		flushSync();
		expect(field.validityData.initialValue).toBe("b");
	});

	describe("pending validation", () => {
		const debounced = () =>
			setup({
				props: {
					validate: vi.fn(() => null),
					validationMode: "onChange",
					validationDebounceTime: 100,
				},
			});

		it("is dropped when the active control changes", () => {
			const { props, field } = debounced();
			connect(field);
			field.attachControl({}, createControl({ value: "a" }));
			flushSync();
			field.valueChanged("x", true);
			field.attachControl({}, createControl({ value: "b" }));
			flushSync();
			scheduler.advance(100);
			expect(props.validate).not.toHaveBeenCalled();
		});

		it("is dropped when the active control detaches", () => {
			const { props, field } = debounced();
			connect(field);
			const release = field.attachControl({}, createControl({ value: "a" }));
			flushSync();
			field.valueChanged("x", true);
			release();
			flushSync();
			scheduler.advance(100);
			expect(props.validate).not.toHaveBeenCalled();
		});

		it("is kept on the first attachment", () => {
			const { props, field } = debounced();
			connect(field);
			field.valueChanged("x", true);
			field.attachControl({}, createControl({ value: "a" }));
			flushSync();
			scheduler.advance(100);
			// oxlint-disable-next-line vitest/prefer-called-exactly-once-with -- the assertions stay as they were written
			expect(props.validate).toHaveBeenCalledOnce();
			expect(props.validate).toHaveBeenCalledWith("x", { other: 1 });
		});

		it("is dropped when the field is destroyed", () => {
			const { props, field } = debounced();
			connect(field);
			field.valueChanged("x", true);
			roots.splice(0).forEach((cleanup) => cleanup());
			scheduler.advance(100);
			expect(props.validate).not.toHaveBeenCalled();
		});
	});

	it("registers with the form only while an enabled control is attached", () => {
		const { field, form, registered, unregister } = setup();
		connect(field);
		expect(form.registerField).not.toHaveBeenCalled();

		const control = createControl({ value: "a" });
		const release = field.attachControl({}, control);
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
		const { field, registered } = setup();
		connect(field);
		field.attachControl({}, createControl());
		flushSync();
		expect(registered.size).toBe(1);
		roots.splice(0).forEach((cleanup) => cleanup());
		expect(registered.size).toBe(0);
	});
});

describe("FieldStore: focus", () => {
	it("is focused while its owner holds focus", () => {
		const { field } = setup();
		const a = {};
		const b = {};
		field.focus(a);
		expect(field.focused).toBe(true);
		expect(field.state.focused).toBe(true);
		field.blur(b);
		expect(field.focused).toBe(true);
		field.blur(a);
		expect(field.focused).toBe(false);
	});

	it("ignores a blur from a control that lost focus ownership", () => {
		const { field } = setup();
		const a = {};
		const b = {};
		field.focus(a);
		field.focus(b);
		field.blur(a);
		expect(field.focused).toBe(true);
		field.blur(b);
		expect(field.focused).toBe(false);
	});
});
