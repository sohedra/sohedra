// NumberField's styling hooks on the web: the data attributes its parts render, and how state maps
// to them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { NumberFieldRootState } from "./number-field-types.js";

/** The data attributes NumberField.Root renders. */
export const NumberFieldRootDataAttributes = {
	/** Present while scrubbing. */
	scrubbing: "data-scrubbing",
	/** Present when the number field is disabled. */
	disabled: "data-disabled",
	/** Present when the number field is readonly. */
	readonly: "data-readonly",
	/** Present when the number field is required. */
	required: "data-required",
	/** Present when the number field is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the number field is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the number field has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the number field's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the number field is filled (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the number field is focused (when wrapped in Field.Root). */
	focused: "data-focused",
} as const;

/** The data attributes NumberField.Group renders: the same as the root's. */
export const NumberFieldGroupDataAttributes = NumberFieldRootDataAttributes;
/** The data attributes NumberField.Increment renders: the same as the root's. */
export const NumberFieldIncrementDataAttributes = NumberFieldRootDataAttributes;
/** The data attributes NumberField.Decrement renders: the same as the root's. */
export const NumberFieldDecrementDataAttributes = NumberFieldRootDataAttributes;
/** The data attributes NumberField.Input renders: the same as the root's. */
export const NumberFieldInputDataAttributes = NumberFieldRootDataAttributes;
/** The data attributes NumberField.ScrubArea renders: the same as the root's. */
export const NumberFieldScrubAreaDataAttributes = NumberFieldRootDataAttributes;
/** The data attributes NumberField.ScrubAreaCursor renders: the same as the root's. */
export const NumberFieldScrubAreaCursorDataAttributes = NumberFieldRootDataAttributes;

/** NumberField state → data attributes, for every part: the value and text aren't rendered. */
export const numberFieldStateMapping: StateAttributesMapping<NumberFieldRootState> = {
	inputValue: () => null,
	value: () => null,
	...fieldValidityMapping,
};
