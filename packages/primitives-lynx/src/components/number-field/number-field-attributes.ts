// NumberField's styling hooks on Lynx: the classes its parts render, and how state maps
// to them.
import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { NumberFieldRootState } from "./number-field-types.js";

/** The classes NumberField.Root renders. */
export const NumberFieldRootClasses = {
	/** Present while scrubbing. */
	scrubbing: "ui-scrubbing",
	/** Present when the number field is disabled. */
	disabled: "ui-disabled",
	/** Present when the number field is readonly. */
	readonly: "ui-readonly",
	/** Present when the number field is required. */
	required: "ui-required",
	/** Present when the number field is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the number field is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the number field has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the number field's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the number field is filled (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the number field is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes NumberField.Group renders: the same as the root's. */
export const NumberFieldGroupClasses = NumberFieldRootClasses;
/** The classes NumberField.Increment renders: the same as the root's. */
export const NumberFieldIncrementClasses = NumberFieldRootClasses;
/** The classes NumberField.Decrement renders: the same as the root's. */
export const NumberFieldDecrementClasses = NumberFieldRootClasses;
/** The classes NumberField.Input renders: the same as the root's. */
export const NumberFieldInputClasses = NumberFieldRootClasses;
/** The classes NumberField.ScrubArea renders: the same as the root's. */
export const NumberFieldScrubAreaClasses = NumberFieldRootClasses;

/** NumberField state → classes, for every part: the value and text aren't rendered. */
export const numberFieldStateMapping: StateAttributesMapping<NumberFieldRootState> = {
	inputValue: () => null,
	value: () => null,
	...fieldValidityMapping,
};
