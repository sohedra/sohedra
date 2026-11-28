// Field's styling hooks on the web: the data attributes its parts render, and how state maps to
// them.
import type { FieldErrorState } from "@sohedra/primitives-core/field";
import type { FieldRootState } from "@sohedra/primitives-core/foundation/form";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

const FIELD_STATE_ATTRIBUTES = {
	/** Present when the field is disabled. */
	disabled: "data-disabled",
	/** Present when the field has been touched. */
	touched: "data-touched",
	/** Present when the field's value has changed. */
	dirty: "data-dirty",
	/** Present when the field is in a valid state. */
	valid: "data-valid",
	/** Present when the field is in an invalid state. */
	invalid: "data-invalid",
	/** Present when the field is filled. */
	filled: "data-filled",
	/** Present when the field control is focused. */
	focused: "data-focused",
} as const;

/** The data attributes Field.Root renders. */
export const FieldRootDataAttributes = FIELD_STATE_ATTRIBUTES;
/** The data attributes Field.Label renders. */
export const FieldLabelDataAttributes = FIELD_STATE_ATTRIBUTES;
/** The data attributes Field.Description renders. */
export const FieldDescriptionDataAttributes = FIELD_STATE_ATTRIBUTES;
/** The data attributes Field.Control renders. */
export const FieldControlDataAttributes = FIELD_STATE_ATTRIBUTES;
/** The data attributes Field.Item renders. */
export const FieldItemDataAttributes = FIELD_STATE_ATTRIBUTES;
/** The data attributes Field.Error renders. */
export const FieldErrorDataAttributes = {
	...FIELD_STATE_ATTRIBUTES,
	/** Present when the error message begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the error message is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

const VALID = { [FIELD_STATE_ATTRIBUTES.valid]: "" };
const INVALID = { [FIELD_STATE_ATTRIBUTES.invalid]: "" };

/** Field state → data attributes: validity is absent until validated, then valid or invalid. */
export const fieldStateMapping: StateAttributesMapping<FieldRootState> = {
	valid(value): Record<string, string> | null {
		if (value === null) {
			return null;
		}
		return value ? VALID : INVALID;
	},
};

/** Field.Error's state → data attributes: the field's validity, and its transition status. */
export const fieldErrorStateMapping: StateAttributesMapping<FieldErrorState> = {
	...fieldStateMapping,
	...transitionStatusMapping,
};
