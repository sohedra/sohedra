import { untrack } from "svelte";

import type {
	FormErrors,
	FormField,
	FormValidationMode,
	FormValues,
	FormView,
} from "../../foundation/form/index.js";
import { type Platform, type PlatformTypes, watch } from "../../foundation/kernel/index.js";
import type { FormState } from "./form-types.js";

/** The Form props the store reads. */
export interface FormStoreProps {
	/** Errors from outside, keyed by field name. */
	readonly errors: FormErrors | undefined;
	/** When the form's fields validate. */
	readonly validationMode: FormValidationMode | undefined;
}

/** What a form is given once, when it is built. */
export interface FormStoreDeps<T extends PlatformTypes> {
	/** The platform: document order and focus for the first invalid field. */
	readonly platform: Platform<T>;
}

const EMPTY_ERRORS: FormErrors = Object.freeze({});

/**
 * A form's fields, errors and submission. Fields register while they have an enabled control; a
 * submit validates every registered field synchronously and is blocked while any is invalid (async
 * validators don't block it). Fields read it as their `FormView`.
 */
export class FormStore<T extends PlatformTypes = PlatformTypes> implements FormView<T> {
	// 1. Inputs
	readonly #props: () => FormStoreProps;
	readonly #platform: Platform<T>;

	// 2. Owned objects
	/** The registered fields, in registration order. */
	readonly #fields = new Set<FormField<T>>();
	#submitCount = 0;
	/** A submit went through: the next errors focus the first invalid field (server errors). */
	#submitted = false;
	#element: T["element"] | null = $state.raw(null);

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor.
	// A re-provided `errors` object (a re-spread) isn't a new value, so it doesn't bring back
	// errors `clearErrors` removed.
	readonly #errorsProp = $derived.by(() => this.#props().errors);

	/** The form errors: a writable derived over the `errors` prop that `clearErrors` reassigns. */
	#errors: FormErrors = $derived.by(() => this.#errorsProp ?? EMPTY_ERRORS);

	/** `false`: a real form. */
	readonly isNull = false;
	/** Form's state: empty. */
	readonly state: FormState = {};
	/** When the form's fields validate. */
	readonly validationMode: FormValidationMode = $derived.by(
		() => this.#props().validationMode ?? "onSubmit",
	);

	/** Pure: no effects, no platform calls. `props` is called inside the deriveds. */
	constructor(props: () => FormStoreProps, deps: FormStoreDeps<T>) {
		this.#props = props;
		this.#platform = deps.platform;
	}

	/** The errors the form holds now. */
	get errors(): FormErrors {
		return this.#errors;
	}

	/** How many times the form was submitted. */
	get submitCount(): number {
		return this.#submitCount;
	}

	/** The form element while one is attached. */
	get element(): T["element"] | null {
		return this.#element;
	}

	/**
	 * The values of the registered named fields; a later field wins a shared name. A plain object of
	 * snapshots: user code (`onFormSubmit`, a validator) never receives a `$state` proxy.
	 */
	getValues = (): FormValues =>
		untrack(() => {
			const values: FormValues = {};
			for (const field of this.#submittableFields()) {
				const name = field.name;
				if (name) {
					values[name] = $state.snapshot(field.getValue());
				}
			}
			return values;
		});

	/** The registered fields that take part in a submit now, in registration order. */
	#submittableFields(): FormField<T>[] {
		return Array.from(this.#fields).filter((field) => field.isSubmittable?.() ?? true);
	}

	// 4. Intents
	/**
	 * The form element was attached. Returns the release function, which only clears the element
	 * while it is still this one.
	 */
	attachElement = (element: T["element"]): (() => void) => {
		this.#element = element;
		return () => {
			if (untrack(() => this.#element) === element) {
				this.#element = null;
			}
		};
	};

	/** Removes the form error for `name`. */
	clearErrors = (name: string | undefined): void => {
		if (!name) {
			return;
		}
		const errors = untrack(() => this.#errors);
		if (!Object.prototype.hasOwnProperty.call(errors, name)) {
			return;
		}
		const next = { ...errors };
		delete next[name];
		this.#errors = next;
	};

	/** Registers a field while it has an enabled control. Returns the unregister function. */
	registerField = (field: FormField<T>): (() => void) => {
		this.#fields.add(field);
		return () => {
			this.#fields.delete(field);
		};
	};

	/** Validates every field, or the first field named `fieldName`. */
	validate = (fieldName?: string): void => {
		untrack(() => {
			if (fieldName) {
				this.#submittableFields()
					.find((field) => field.name === fieldName)
					?.validate();
				return;
			}
			// A copy: validating can unregister a field (its control gets disabled).
			for (const field of this.#submittableFields()) {
				field.validate();
			}
		});
	};

	/**
	 * Focuses the first invalid field's control in document order, selecting a text field's text.
	 * Returns whether any field is invalid, with or without a control to focus: submission stays
	 * blocked while an invalid field's controls are unmounted or disabled.
	 */
	focusFirstInvalid = (): boolean =>
		untrack(() => {
			let hasInvalid = false;
			let first: T["element"] | null = null;
			for (const field of this.#submittableFields()) {
				if (field.combinedValidityData.state.valid !== false) {
					continue;
				}
				hasInvalid = true;
				const control = field.controlElement;
				if (control && (!first || this.#platform.order.compare(control, first) < 0)) {
					first = control;
				}
			}
			if (first) {
				this.#platform.focus.focus(first, { select: true });
				return true;
			}
			return hasInvalid;
		});

	/**
	 * A submit: counts it, validates every field synchronously, and decides. Returns `false` when
	 * the submit must be blocked (the first invalid field is focused then).
	 */
	submit = (): boolean => {
		this.#submitCount += 1;
		this.validate();
		if (this.focusFirstInvalid()) {
			return false;
		}
		this.#submitted = true;
		return true;
	};

	// 5. Lifetime
	/** The focus after a submit's errors arrive. Called once by Form. */
	connect(): void {
		// Errors that arrive after a submit went through (a server's answer) focus the first
		// invalid field, once.
		watch(
			() => this.#errors,
			() => {
				if (!this.#submitted) {
					return;
				}
				this.#submitted = false;
				this.focusFirstInvalid();
			},
			{ lazy: true },
		);
	}
}
