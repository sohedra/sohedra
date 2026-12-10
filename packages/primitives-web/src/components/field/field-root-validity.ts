import {
	type FieldValidityFlags,
	type NativeValidity,
	VALIDITY_KEYS,
	type ValiditySource,
} from "@sohedra/primitives-core/foundation/form";

/** What a field's validity source reads, from its options function. */
export interface ValiditySourceOptions {
	/** The active control's registered inputs, in registration order. */
	readonly inputs: Iterable<HTMLInputElement>;
	/** The element of the Form around the field, if any. */
	readonly formElement: HTMLFormElement | null;
}

/**
 * Whether an input takes part in the surrounding form: not disabled, and not associated with
 * another form (a portalled input without a `form` attribute still counts).
 */
function isEligibleInput(input: HTMLInputElement, formElement: HTMLFormElement | null): boolean {
	if (input.matches(":disabled")) {
		return false;
	}
	if (!formElement || input.form === formElement) {
		return true;
	}
	return input.form === null && !input.hasAttribute("form");
}

/**
 * The input whose validity represents a field with several inputs: the first eligible invalid one
 * in registration order, else the first eligible one.
 */
function findRepresentativeInput(options: ValiditySourceOptions): HTMLInputElement | null {
	let fallback: HTMLInputElement | null = null;
	for (const input of options.inputs) {
		if (!isEligibleInput(input, options.formElement)) {
			continue;
		}
		if (!input.validity.valid) {
			return input;
		}
		fallback ??= input;
	}
	return fallback;
}

/**
 * Reads a field's native validity for its validation, and owns the custom validity message the
 * field installs: it restores the message it displaced, and never adopts a native constraint
 * message as one.
 */
export function createValiditySource(options: () => ValiditySourceOptions): ValiditySource {
	// The input the field's message is on, the message, and the custom message it displaced.
	let owned: [element: HTMLInputElement, message: string, displaced: string] | null = null;

	return {
		read(): NativeValidity | null {
			const input = findRepresentativeInput(options());
			if (!input) {
				return null;
			}
			const state = {} as Record<keyof FieldValidityFlags, boolean>;
			for (const key of VALIDITY_KEYS) {
				state[key] = input.validity[key];
			}
			return { state, message: input.validationMessage, willValidate: input.willValidate };
		},
		setCustomError(message) {
			const input = findRepresentativeInput(options());
			if (!input) {
				return;
			}
			// Never reinstall a native constraint message as custom validity.
			const displaced = input.validity.customError ? input.validationMessage : "";
			const ownMessage = message.replace(/\r\n?/g, "\n");
			input.setCustomValidity(ownMessage);
			owned = [input, ownMessage, displaced];
		},
		representative: () => findRepresentativeInput(options()),
		// Barred by an ancestor (a disabled native fieldset), not by the inputs' own `disabled`: a
		// field whose controls are each disabled keeps validating.
		isDisabled() {
			const inputs = Array.from(options().inputs);
			return (
				inputs.every((input) => input.matches(":disabled")) &&
				inputs.some((input) => !input.disabled)
			);
		},
		isSubmittable(input) {
			const element = input as HTMLInputElement;
			const { formElement } = options();
			// Without a Form there is no submission to filter for.
			return !formElement || (element.checked && isEligibleInput(element, formElement));
		},
		clearCustomError() {
			const record = owned;
			owned = null;
			// Someone else replacing the message takes ownership; barred controls hide
			// `validationMessage`, so the field's own message is assumed still installed there.
			if (record && (!record[0].willValidate || record[0].validationMessage === record[1])) {
				record[0].setCustomValidity(record[2]);
			}
		},
	};
}
