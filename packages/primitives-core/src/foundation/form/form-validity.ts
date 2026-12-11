// A field's validity as plain data, and the platform's view of its controls' native validity.

import type { FieldValidityFlags, FieldValidityData, ValiditySource } from "./form-types.js";

/** The validity flags of a field nothing has invalidated. */
export const DEFAULT_VALIDITY_STATE: Readonly<FieldValidityFlags> = /* @__PURE__ */ Object.freeze({
	badInput: false,
	customError: false,
	patternMismatch: false,
	rangeOverflow: false,
	rangeUnderflow: false,
	stepMismatch: false,
	tooLong: false,
	tooShort: false,
	typeMismatch: false,
	valid: null,
	valueMissing: false,
});

/** The keys of a validity state, in a fixed order (`valid` included). */
export const VALIDITY_KEYS = /* @__PURE__ */ Object.keys(DEFAULT_VALIDITY_STATE) as Array<
	keyof FieldValidityFlags
>;

/** A validity state that is valid, or invalid through a custom error only. */
export function makeValidityState(customError: boolean): FieldValidityFlags {
	return { ...DEFAULT_VALIDITY_STATE, valid: !customError, customError };
}

/**
 * Combines the field's client-side validity data with the external invalid state (the `invalid`
 * prop and form errors) to determine the field's true validity.
 */
export function getCombinedFieldValidityData(
	validityData: FieldValidityData,
	invalid: boolean | undefined,
): FieldValidityData {
	return {
		...validityData,
		state: {
			...validityData.state,
			valid: !invalid && validityData.state.valid,
		},
	};
}

/** A source with no inputs: the field validates its logical value only. */
export const NULL_VALIDITY_SOURCE: ValiditySource = /* @__PURE__ */ Object.freeze({
	read: () => null,
	setCustomError() {},
	clearCustomError() {},
});
