import {
	type FieldValidityData,
	type FieldValidityFlags,
	type FormValidationMode,
	makeValidityState,
	type NativeValidity,
	VALIDITY_KEYS,
	type ValiditySource,
} from "../../foundation/form/index.js";
import { type Scheduler, Timeout } from "../../foundation/kernel/index.js";
import type { FieldValidateResult } from "./field-types.js";

/** What a field's validation reads of its field and writes back. Getters are read at call time. */
export interface FieldValidationView {
	/**
	 * The field's combined validity (`invalid` prop, form errors, disabled included). It follows
	 * what `publish` last published: revalidation runs only while it is `false`.
	 */
	readonly valid: boolean | null;
	/** When the field validates. */
	readonly validationMode: FormValidationMode;
	/** How long a change waits before it validates in `onChange` mode, in milliseconds. */
	readonly validationDebounceTime: number;
	/** Whether the value was ever changed or validated on request (enables `valueMissing`). */
	readonly markedDirty: boolean;
	/** The validity last published. */
	readonly validityData: FieldValidityData;
	/** The native validity of the field's inputs, read through the platform. */
	readonly validitySource: ValiditySource;
	/** Whether a value change validates now. */
	shouldValidateOnChange(): boolean;
	/** Runs the user's `validate`. */
	runValidate(
		value: unknown,
	): FieldValidateResult | PromiseLike<FieldValidateResult> | Promise<FieldValidateResult>;
	/** Takes a validation's result. */
	publish(data: FieldValidityData): void;
}

/** What a field's validation is given once. */
export interface FieldValidationStoreDeps {
	/** The field it validates. */
	readonly field: FieldValidationView;
	/** The platform's clock, for the debounce. */
	readonly scheduler: Scheduler;
}

/**
 * A field's validation: native constraints read through the platform's validity source, then the
 * user's `validate`, synchronous or async, with debounce. Each run and each cancel starts a new
 * generation, so a stale async result is dropped; the only `await` is on the user's validator.
 */
export class FieldValidationStore {
	// 1. Inputs
	readonly #field: FieldValidationView;

	// 2. Owned objects
	readonly #debounce: Timeout;
	#generation = 0;

	/** Pure: reads no context and starts nothing. */
	constructor(deps: FieldValidationStoreDeps) {
		this.#field = deps.field;
		this.#debounce = new Timeout(deps.scheduler);
	}

	/** Drops the in-flight run and starts a new generation. */
	#begin(): number {
		this.#generation += 1;
		return this.#generation;
	}

	// 4. Intents
	/**
	 * Validates `value` now. With `revalidate`, only an invalid field is checked again (the user is
	 * fixing it), and only `valueMissing` clears before the next full validation.
	 */
	commit = async (value: unknown, revalidate = false): Promise<void> => {
		const generation = this.#begin();
		const host = this.#field;
		const source = host.validitySource;

		const publish = (state: FieldValidityFlags, messages: string[]) => {
			// `valueMissing` may be suppressed while the native message remains non-empty.
			const errors = state.valid === false ? messages : [];
			host.publish({
				value,
				state,
				error: errors[0] ?? "",
				errors,
				initialValue: host.validityData.initialValue,
			});
		};

		let native = source.read();

		if (revalidate) {
			if (host.valid !== false || !native) {
				return;
			}
			if (!native.state.valueMissing) {
				// The required value is now present: valid for this change. Other native errors (such
				// as typeMismatch) are caught by the next full validation.
				source.clearCustomError();
				// Clearing can leave another input's custom error as the representative one.
				const current = source.read();
				const foreign = current?.state.customError ? nativeErrors(current) : [];
				publish(makeValidityState(foreign.length > 0), foreign);
				return;
			}
			// A stale custom error can coexist with valueMissing, but defer any other native errors.
			for (const key of VALIDITY_KEYS) {
				if (
					key !== "valid" &&
					key !== "valueMissing" &&
					key !== "customError" &&
					native.state[key]
				) {
					return;
				}
			}
			// Still missing: publish the native state now; custom validation waits for its boundary.
		}

		this.#debounce.clear();
		// Don't read the field's own previous message back as a native constraint.
		source.clearCustomError();

		const refresh = (): FieldValidityFlags => {
			native = source.read();
			// Barred controls expose no usable native constraint state.
			return native?.willValidate ? stateOf(native, host.markedDirty) : makeValidityState(false);
		};

		let nextState = refresh();
		let errors = nativeErrors(native);
		const validatingOnChange = host.shouldValidateOnChange();

		// Native or externally set errors take precedence outside onChange validation.
		if (errors.length === 0 || validatingOnChange) {
			const resultOrPromise = host.runValidate(value);
			let result: FieldValidateResult;

			if (isPromiseLike(resultOrPromise)) {
				// Unknown while the validator runs, so neutral, but what blocks submission now stays:
				// native failures, and a previous custom error outside onSubmit mode.
				if (nextState.valid === false) {
					publish(nextState, errors);
				} else if (host.validationMode === "onSubmit" || !host.validityData.state.customError) {
					nextState = { ...nextState, valid: null };
					publish(nextState, errors);
				}
				// A rejected validator keeps the published state, so a transient failure can't retire
				// an error and unblock submission.
				result = await resultOrPromise;
				if (generation !== this.#generation) {
					return;
				}
				nextState = refresh();
			} else {
				result = resultOrPromise;
			}

			// Empty results and empty array entries are valid.
			errors = result ? ([] as string[]).concat(result).filter(Boolean) : [];

			if (errors.length > 0) {
				nextState = { ...nextState, valid: false, customError: true };
				// Custom errors for barred controls stay in field state only.
				if (native?.willValidate) {
					source.setCustomError(errors.join("\n"));
				}
			} else {
				errors = nativeErrors(source.read());
			}
		}

		publish(nextState, errors);
	};

	/**
	 * A value change: validates now, after the debounce, or (outside onChange validation) only
	 * revalidates an invalid field. `cancelPending` drops pending work without validating.
	 */
	change = (value: unknown, cancelPending = false): void => {
		this.#debounce.clear();
		this.#begin();
		if (cancelPending) {
			return;
		}
		const host = this.#field;
		const onChange = host.shouldValidateOnChange();
		const debounce = host.validationDebounceTime;
		if (onChange && value !== "" && debounce) {
			this.#debounce.start(debounce, () => void this.commit(value));
		} else {
			void this.commit(value, !onChange);
		}
	};

	// 5. Lifetime
	/** Drops pending and in-flight work. The field calls it when it goes away. */
	dispose(): void {
		this.#debounce.clear();
		this.#begin();
	}
}

function nativeErrors(native: NativeValidity | null): string[] {
	return native && native.message ? [native.message] : [];
}

function stateOf(native: NativeValidity, markedDirty: boolean): FieldValidityFlags {
	const state = { ...native.state } as FieldValidityFlags;
	let onlyValueMissing = false;
	for (const key of VALIDITY_KEYS) {
		if (key === "valid") {
			continue;
		}
		if (key === "valueMissing" && state[key]) {
			onlyValueMissing = true;
		} else if (state[key]) {
			return state;
		}
	}
	// `valueMissing` alone marks the field invalid only once it was changed, to reduce noise.
	if (onlyValueMissing && !markedDirty) {
		state.valid = true;
		state.valueMissing = false;
	}
	return state;
}

function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
	return typeof value === "object" && value !== null && "then" in value;
}
