import { untrack } from "svelte";

import {
	DEFAULT_VALIDITY_STATE,
	type FieldControlRegistration,
	type FieldRootState,
	type FieldRootView,
	type FieldsetView,
	type FieldValidityData,
	type FormField,
	type FormValidationMode,
	type FormView,
	getCombinedFieldValidityData,
	type InputRegistration,
	type ValiditySource,
} from "../../foundation/form/index.js";
import {
	callUser,
	ClaimedValue,
	type Platform,
	type PlatformTypes,
	type Scheduler,
	watch,
} from "../../foundation/kernel/index.js";
import { getFormError, isFormError } from "./field-rules.js";
import type { FieldValidate } from "./field-types.js";
import { FieldValidationStore, type FieldValidationView } from "./field-validation-store.js";

/** The Field.Root props the store reads. */
export interface FieldStoreProps {
	/** Whether the field ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The field's name in its form. */
	readonly name: string | undefined;
	/** The custom validator. */
	readonly validate: FieldValidate | undefined;
	/** When the field validates; the form's mode when not set. */
	readonly validationMode: FormValidationMode | undefined;
	/** How long a change waits before it validates in `onChange` mode, in milliseconds. */
	readonly validationDebounceTime: number | undefined;
	/** Whether the app marks the field invalid. */
	readonly invalid: boolean | undefined;
	/** The app's dirty state, when it controls it. */
	readonly dirty: boolean | undefined;
	/** The app's touched state, when it controls it. */
	readonly touched: boolean | undefined;
}

/** What a field is given once, when it is built. */
export interface FieldStoreDeps<T extends PlatformTypes> {
	/** The enclosing fieldset: `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The enclosing form: `NULL_FORM` outside one. */
	readonly form: FormView<T>;
	/** Reads the native validity of {@link FieldStore.inputs}: supplied by the platform. */
	readonly validitySource: ValiditySource;
	/** The platform: its scheduler times the debounce. */
	readonly platform: Platform<T>;
}

/**
 * The value without `$state` proxies, for user code: arrays and plain objects (which Svelte
 * proxies) are snapshotted. Other objects, such as class instances, stay the same object.
 */
function plainValue(value: unknown): unknown {
	if (value === null || typeof value !== "object" || Array.isArray(value)) {
		return $state.snapshot(value);
	}
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null ? $state.snapshot(value) : value;
}

/**
 * A field's state: touched, dirty, filled, focused, validity, the attached control, and
 * validation. Its parts and controls read it as their `FieldRootView`, a form as a `FormField`.
 */
export class FieldStore<T extends PlatformTypes = PlatformTypes>
	implements FieldRootView<T>, FormField<T>, FieldValidationView
{
	// 1. Inputs
	readonly #props: () => FieldStoreProps;
	readonly #fieldset: FieldsetView;
	readonly #form: FormView<T>;
	readonly #source: ValiditySource;
	readonly #scheduler: Scheduler;

	// 2. Owned objects
	readonly #validation: FieldValidationStore;
	/** Native inputs keyed by the control (owner token) that registered them; opaque to core. */
	readonly #inputs = new Map<object, Map<T["element"], InputRegistration<T>>>();
	readonly #control = new ClaimedValue<FieldControlRegistration<T>>();
	#touched = $state(false);
	#dirty = $state(false);
	#focused = $state(false);
	#focusOwner: object | null = null;
	#initialValueCaptured = false;
	/**
	 * Whether the value was ever changed or validated on request. It follows the `dirty` prop while
	 * it is set and `#markDirty` overrides it; removing the prop keeps the last value.
	 */
	#markedDirty: boolean = $state(false);
	#validityData: FieldValidityData = $state.raw({
		state: DEFAULT_VALIDITY_STATE,
		error: "",
		errors: [],
		value: null,
		initialValue: null,
	});

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	readonly #dirtyProp = $derived.by(() => this.#props().dirty);
	readonly #touchedProp = $derived.by(() => this.#props().touched);
	/** The attached control while it is enabled: the one that takes part in validation. */
	readonly #activeControl = $derived.by(() => {
		const control = this.#control.current;
		return control && !control.disabled ? control : undefined;
	});

	/** `false`: a real field. */
	readonly isNull = false;
	/** Whether the field ignores user interaction: its own prop or its fieldset's. */
	readonly disabled: boolean = $derived.by(
		() => this.#fieldset.disabled || (this.#props().disabled ?? false),
	);
	/** When the field validates: its own mode, else its form's. */
	readonly validationMode: FormValidationMode = $derived.by(
		() => this.#props().validationMode ?? this.#form.validationMode,
	);
	/** How long a change waits before it validates in `onChange` mode, in milliseconds. */
	readonly validationDebounceTime: number = $derived.by(
		() => this.#props().validationDebounceTime ?? 0,
	);
	/** Whether the field was touched: the `touched` prop while it is set. */
	readonly touched: boolean = $derived.by(() => this.#touchedProp ?? this.#touched);
	/** Whether the value differs from the initial one: the `dirty` prop while it is set. */
	readonly dirty: boolean = $derived.by(() => this.#dirtyProp ?? this.#dirty);
	/** Field.Root's name, else the active control's own name. */
	readonly name: string | undefined = $derived.by(
		() => this.#props().name ?? this.#activeControl?.name,
	);
	/** Whether the control holds a value. */
	readonly filled: boolean = $derived.by(() => this.#control.current?.filled ?? false);
	/** App-controlled invalidity: the `invalid` prop or a form error. */
	readonly invalid: boolean = $derived.by(
		() => this.#props().invalid === true || isFormError(getFormError(this.#form.errors, this.name)),
	);
	/**
	 * App-controlled invalidity keeps the field invalid even while disabled; computed validity
	 * (native constraints and `validate`) is suppressed, as disabled controls take no part in it.
	 */
	readonly valid: boolean | null = $derived.by(
		() => !this.invalid && (this.disabled ? null : this.#validityData.state.valid),
	);
	/** The field's validity combined with its external invalid state. */
	readonly combinedValidityData: FieldValidityData = $derived.by(() =>
		getCombinedFieldValidityData(this.#validityData, this.invalid),
	);

	/** Field.Root's state, which every field part and field-aware control adds to its own. */
	readonly state: FieldRootState = $derived.by(() => ({
		disabled: this.disabled,
		touched: this.touched,
		dirty: this.dirty,
		valid: this.valid,
		filled: this.filled,
		focused: this.#focused,
	}));

	/**
	 * Pure: no effects, no platform calls. `props` is called inside the deriveds, so each prop stays
	 * reactive.
	 */
	constructor(props: () => FieldStoreProps, deps: FieldStoreDeps<T>) {
		this.#props = props;
		this.#fieldset = deps.fieldset;
		this.#form = deps.form;
		this.#source = deps.validitySource;
		this.#scheduler = deps.platform.scheduler;
		this.#validation = new FieldValidationStore({ field: this, scheduler: this.#scheduler });
		this.#markedDirty = untrack(() => props().dirty ?? false);
	}

	/** The form the field is in. */
	get form(): FormView<T> {
		return this.#form;
	}

	/** The platform's scheduler, for the timing of the field's parts. */
	get scheduler(): Scheduler {
		return this.#scheduler;
	}

	/** The validity last published by validation, a reset, or the first control's baseline. */
	get validityData(): FieldValidityData {
		return this.#validityData;
	}

	/** Whether the field's control is focused. */
	get focused(): boolean {
		return this.#focused;
	}

	/** Whether the value was ever changed or validated on request (enables `valueMissing`). */
	get markedDirty(): boolean {
		return this.#markedDirty;
	}

	/** The native validity of the field's inputs. */
	get validitySource(): ValiditySource {
		return this.#source;
	}

	/** The element a form focuses when the field is its first invalid one. */
	get controlElement(): T["element"] | null {
		return this.#activeControl?.element ?? null;
	}

	/**
	 * The native inputs whose validity represents the field: the active control's only, so an
	 * outgoing control still mounted during an outro doesn't count. Read by the platform.
	 */
	get inputs(): Iterable<T["element"]> {
		const control = this.#activeControl;
		return (control && this.#inputs.get(control)?.keys()) || [];
	}

	/** The focus target of the representative input among the active control's inputs. */
	inputControl = (): T["element"] | null => {
		const control = untrack(() => this.#activeControl);
		const input = this.#source.representative?.();
		if (!control || !input) {
			return null;
		}
		return this.#inputs.get(control)?.get(input as T["element"])?.control ?? null;
	};

	/** The values of the inputs `owner` registered that a form would submit now. */
	submittedInputValues = (owner: object): ReadonlySet<string> => {
		const values = new Set<string>();
		const isSubmittable = this.#source.isSubmittable;
		for (const [input, registration] of this.#inputs.get(owner) ?? []) {
			if (registration.value !== undefined && (!isSubmittable || isSubmittable(input))) {
				values.add(registration.value);
			}
		}
		return values;
	};

	/** Whether a value change validates now: in `onChange` mode, or after a submit in `onSubmit`. */
	shouldValidateOnChange(): boolean {
		const mode = this.validationMode;
		return mode === "onChange" || (mode === "onSubmit" && this.#form.submitCount > 0);
	}

	/** Runs the user's `validate` with plain values, never `$state` proxies. */
	runValidate(value: unknown): ReturnType<FieldValidationView["runValidate"]> {
		return callUser(this.#props().validate, plainValue(value), this.#form.getValues()) ?? null;
	}

	/** Whether the field takes part in a submit: not while the platform bars all its inputs. */
	isSubmittable = (): boolean => !(this.#source.isDisabled?.() ?? false);

	/** The value a form submits for the field: the active control's. */
	getValue = (): unknown => {
		const control = this.#activeControl;
		return control?.getFormValue ? control.getFormValue() : control?.value;
	};

	// 4. Intents
	/** Takes a validation's result. */
	publish(data: FieldValidityData): void {
		this.#validityData = data;
	}

	/** Attaches the field's control; the newest attachment owns the field. Returns the release. */
	attachControl = (token: object, control: FieldControlRegistration<T>): (() => void) =>
		this.#control.claim(token, control);

	/** Registers a native input of the control `owner`. Returns the unregister function. */
	registerInput = (
		owner: object,
		input: T["element"],
		registration: InputRegistration<T> = {},
	): (() => void) => {
		let inputs = this.#inputs.get(owner);
		if (!inputs) {
			inputs = new Map();
			this.#inputs.set(owner, inputs);
		}
		inputs.set(input, registration);
		return () => {
			if (inputs.get(input) !== registration) {
				return;
			}
			inputs.delete(input);
			if (inputs.size === 0 && this.#inputs.get(owner) === inputs) {
				this.#inputs.delete(owner);
			}
		};
	};

	/** Marks the field touched, unless the `touched` prop controls it. */
	setTouched = (touched: boolean): void => {
		if (untrack(() => this.#touchedProp) !== undefined) {
			return;
		}
		this.#touched = touched;
	};

	/** Marks the field dirty, unless the `dirty` prop controls it. */
	setDirty = (dirty: boolean): void => {
		if (untrack(() => this.#dirtyProp) !== undefined) {
			return;
		}
		if (dirty) {
			this.#markDirty(true);
		}
		this.#dirty = dirty;
	};

	#markDirty(marked: boolean) {
		this.#markedDirty = marked;
	}

	/** Marks the field focused by `owner` (a control). */
	focus = (owner: object): void => {
		this.#focusOwner = owner;
		this.#focused = true;
	};

	/** Clears the focused state if `owner` holds it. */
	blur = (owner: object): void => {
		if (this.#focusOwner === owner) {
			this.#focusOwner = null;
			this.#focused = false;
		}
	};

	/** The control's value changed: updates dirty and, with `validate`, runs change validation. */
	valueChanged = (value: unknown, validate: boolean): void => {
		untrack(() => {
			// Dirty first: change validation reads `markedDirty`.
			this.setDirty(!this.#isInitialValue(value));
			if (!validate) {
				return;
			}
			// Validation before clearing the form error: a revalidation must still see the field
			// invalid.
			this.#validation.change(value);
			this.#form.clearErrors(this.name);
		});
	};

	/** Validates `value` now. */
	commit = (value: unknown): Promise<void> => untrack(() => this.#validation.commit(value));

	/** Validates the active control's value, or the last validated value without one. */
	validate = (): void => {
		this.#markDirty(true);
		untrack(() => {
			const control = this.#activeControl;
			void this.#validation.commit(control ? control.value : this.#validityData.value);
		});
	};

	/** A native form reset restored the control to `value`: validity goes back to neutral. */
	reset = (value: unknown): void => {
		untrack(() => {
			this.#validation.change(undefined, true);
			this.#source.clearCustomError();
			this.#markDirty(this.#dirtyProp ?? false);
			this.#validityData = {
				state: DEFAULT_VALIDITY_STATE,
				error: "",
				errors: [],
				value,
				initialValue: this.#validityData.initialValue,
			};
			this.setDirty(!this.#isInitialValue(value));
			this.#form.clearErrors(this.name);
		});
	};

	/** Whether `value` is the field's baseline, compared as the attached control compares values. */
	#isInitialValue(value: unknown): boolean {
		const initialValue = this.#validityData.initialValue;
		const sameValue = this.#control.current?.sameValue;
		return sameValue ? sameValue(value, initialValue) : value === (initialValue ?? "");
	}

	// 5. Lifetime
	/** The dirty prop, the control's baseline and the form registration. Called once by Field.Root. */
	connect(): void {
		// A set `dirty` prop is the marked-dirty state; removing it keeps the last value.
		watch.pre(
			() => this.#dirtyProp,
			(dirty) => {
				if (dirty !== undefined) {
					this.#markDirty(dirty);
				}
			},
			{ lazy: true },
		);

		// A replaced control's pending validation goes, and the first control sets the baseline.
		watch(
			() => this.#activeControl,
			(next, previous) => {
				// Work owned by a replaced or detached control is dropped (not on first attachment).
				if (previous) {
					this.#validation.change(undefined, true);
				}
				// The baseline belongs to the field, not to a control: a remounted or swapped control
				// must not turn its current value into the initial value.
				if (next && !this.#initialValueCaptured) {
					this.#initialValueCaptured = true;
					const initialValue = next.value;
					if (this.#validityData.initialValue !== initialValue) {
						this.#validityData = { ...this.#validityData, initialValue };
					}
				}
			},
			{ lazy: true },
		);

		// Registered with the form while a control is active; a new active control registers again.
		$effect(() => {
			if (!this.#activeControl || this.#activeControl.formField === false) {
				return;
			}
			return untrack(() => this.#form.registerField(this));
		});

		// Pending and in-flight validation never outlives the field.
		$effect(() => () => this.#validation.dispose());
	}
}
