// Stand-ins for the form job's core tests: a form, a field, a control's registration and a
// validity source, each recording what a store asks of it; and a FieldStore built over them.
import { flushSync } from "svelte";
import { vi } from "vitest";

import { FieldStore, type FieldStoreProps } from "../../src/components/field/index.js";
import {
	DEFAULT_VALIDITY_STATE,
	type FieldControlRegistration,
	type FieldRootView,
	type FieldsetView,
	type FieldValidityData,
	type FormErrors,
	type FormField,
	type FormValidationMode,
	type FormView,
	type NativeValidity,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_FORM,
	type ValiditySource,
} from "../../src/foundation/form/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform } from "./kit-fake-platform.js";

export interface FormStandInOptions {
	errors?: FormErrors;
	validationMode?: FormValidationMode;
	/** The form's element: `null` unless given. */
	element?: object | null;
}

/**
 * A form: `state` holds its errors, validation mode and submit count, which the test may change;
 * its methods are spies, and `log` records the errors it clears. `getValues` answers `{ other: 1 }`.
 */
export function formStandIn(initial: FormStandInOptions = {}) {
	const state = $state({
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
			return state.errors;
		},
		get validationMode() {
			return state.validationMode;
		},
		get submitCount() {
			return state.submitCount;
		},
		element: initial.element ?? null,
		valueChanged: vi.fn(),
		clearErrors: vi.fn((name: string | undefined) => {
			log.push(`clearErrors:${name}`);
			if (name && Object.hasOwn(state.errors, name)) {
				const { [name]: _removed, ...rest } = state.errors;
				state.errors = rest;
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
		requestSubmit: vi.fn(),
		submitOnKey: vi.fn(),
		registerSubmitButton: vi.fn(() => () => {}),
		reset: vi.fn(),
		events: { on: vi.fn(() => () => {}) },
	} satisfies FormView;
	return { form, state, log, registered, unregister };
}

/** A validity source for one always-valid input, writing its custom-error calls to `log`. */
export function validitySourceStandIn(log: string[] = []) {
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

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** A control's registration with its field, as `$state` the test changes. */
export function controlStandIn(initial: Partial<FieldControlRegistration> = {}) {
	const control = $state<Mutable<FieldControlRegistration>>({
		value: "",
		name: undefined,
		filled: false,
		disabled: false,
		element: null,
		...initial,
	});
	return control;
}

export interface FieldStandInOptions {
	disabled?: boolean;
	name?: string;
	touched?: boolean;
	invalid?: boolean;
	validationMode?: FormValidationMode;
	validityData?: Partial<FieldValidityData>;
	/** The field's form: `NULL_FORM` unless given. */
	form?: FormView;
}

/**
 * A field as its parts and controls see it: `state` holds what the test may change (disabled,
 * name, touched, invalid, validity), its intents are spies, and `registerControl` returns `release`.
 * Its scheduler is a fake platform's.
 */
export function fieldStandIn(initial: FieldStandInOptions = {}) {
	const { scheduler } = createFakePlatform();
	const state = $state({
		disabled: initial.disabled ?? false,
		name: initial.name,
		touched: initial.touched ?? false,
		invalid: initial.invalid ?? false,
		validityData: { ...NULL_FIELD.validityData, ...initial.validityData } as FieldValidityData,
	});
	const release = vi.fn();
	const field = {
		...NULL_FIELD,
		isNull: false,
		scheduler,
		get disabled() {
			return state.disabled;
		},
		get name() {
			return state.name;
		},
		get state() {
			return { ...NULL_FIELD.state, disabled: state.disabled, touched: state.touched };
		},
		get invalid() {
			return state.invalid;
		},
		get validityData() {
			return state.validityData;
		},
		validationMode: initial.validationMode ?? "onSubmit",
		form: initial.form ?? NULL_FORM,
		registerControl: vi.fn((_token: object, _control: FieldControlRegistration) => release),
		valueChanged: vi.fn(),
		reset: vi.fn(),
		setTouched: vi.fn(),
		focus: vi.fn(),
		blur: vi.fn(),
		commit: vi.fn(async (_value: unknown) => {}),
	} satisfies FieldRootView;
	return { field, state, release, scheduler };
}

/** Field.Root's props as `$state`, the way the component exposes them. */
export type FieldProps = Mutable<FieldStoreProps>;

export interface FieldOptions {
	props?: Partial<FieldProps>;
	form?: FormStandInOptions;
	fieldset?: FieldsetView;
	/** True connects the field in an effect root, as Field.Root does. */
	connect?: boolean;
	/** Deps that replace the stand-ins, such as `NULL_FORM` for a field outside a form. */
	deps?: { form?: FormView; validitySource?: ValiditySource };
}

/**
 * A FieldStore over `$state` props, in a form stand-in, with a validity source stand-in that logs
 * to the form's `log` (unless `deps` replace them), on a fake platform. `disconnect` tears down what `connect` set up; it also
 * runs when the test finishes.
 */
export function createField(options: FieldOptions = {}) {
	const props = $state<FieldProps>({
		disabled: undefined,
		name: undefined,
		validate: undefined,
		validationMode: undefined,
		validationDebounceTime: undefined,
		invalid: undefined,
		dirty: undefined,
		touched: undefined,
		...options.props,
	});
	const form = formStandIn(options.form);
	const source = validitySourceStandIn(form.log);
	const platform = createFakePlatform();
	const field = new FieldStore(() => props, {
		fieldset: options.fieldset ?? NULL_FIELDSET,
		form: options.deps?.form ?? form.form,
		validitySource: options.deps?.validitySource ?? source,
		platform,
	});
	let disconnect = () => {};
	if (options.connect) {
		disconnect = root(() => field.connect());
		flushSync();
	}
	return {
		props,
		field,
		source,
		scheduler: platform.scheduler,
		form: form.form,
		formState: form.state,
		log: form.log,
		registered: form.registered,
		unregister: form.unregister,
		disconnect,
	};
}
