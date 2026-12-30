// Checkbox's styling hooks on Lynx: the classes its parts render, and how state maps to
// them.
import type { CheckboxIndicatorState, CheckboxRootState } from "@sohedra/primitives-core/checkbox";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The classes Checkbox.Root renders. */
export const CheckboxRootClasses = {
	/** Present when the checkbox is checked. */
	checked: "ui-checked",
	/** Present when the checkbox is not checked. */
	unchecked: "ui-unchecked",
	/** Present when the checkbox is in an indeterminate state. */
	indeterminate: "ui-indeterminate",
	/** Present when the checkbox is disabled. */
	disabled: "ui-disabled",
	/** Present when the checkbox is readonly. */
	readonly: "ui-readonly",
	/** Present when the checkbox is required. */
	required: "ui-required",
	/** Present when the checkbox is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the checkbox is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the checkbox has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the checkbox's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the checkbox is checked (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the checkbox is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes Checkbox.Indicator renders. */
export const CheckboxIndicatorClasses = {
	/** Present when the checkbox is checked. */
	checked: CheckboxRootClasses.checked,
	/** Present when the checkbox is not checked. */
	unchecked: CheckboxRootClasses.unchecked,
	/** Present when the checkbox is in an indeterminate state. */
	indeterminate: CheckboxRootClasses.indeterminate,
	/** Present when the checkbox is disabled. */
	disabled: CheckboxRootClasses.disabled,
	/** Present when the checkbox is readonly. */
	readonly: CheckboxRootClasses.readonly,
	/** Present when the checkbox is required. */
	required: CheckboxRootClasses.required,
	/** Present when the checkbox indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the checkbox indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Present when the checkbox is in a valid state (when wrapped in Field.Root). */
	valid: CheckboxRootClasses.valid,
	/** Present when the checkbox is in an invalid state (when wrapped in Field.Root). */
	invalid: CheckboxRootClasses.invalid,
	/** Present when the checkbox has been touched (when wrapped in Field.Root). */
	touched: CheckboxRootClasses.touched,
	/** Present when the checkbox's value has changed (when wrapped in Field.Root). */
	dirty: CheckboxRootClasses.dirty,
	/** Present when the checkbox is checked (when wrapped in Field.Root). */
	filled: CheckboxRootClasses.filled,
	/** Present when the checkbox is focused (when wrapped in Field.Root). */
	focused: CheckboxRootClasses.focused,
} as const;

/** Present on a parent checkbox: the one that ticks its group's children. */
export const PARENT_CHECKBOX_CLASS = "ui-parent";

/**
 * Checkbox state → classes: `ui-checked` or `ui-unchecked` unless the checkbox is
 * indeterminate (`ui-indeterminate` then), and the field's validity. A function of the state,
 * because what `checked` renders depends on `indeterminate`.
 */
export function checkboxStateMapping(
	state: CheckboxRootState,
): StateAttributesMapping<CheckboxRootState> {
	return {
		checked(value): string | null {
			if (state.indeterminate) {
				return null;
			}
			return value ? CheckboxRootClasses.checked : CheckboxRootClasses.unchecked;
		},
		...fieldValidityMapping,
	};
}

/** Checkbox.Indicator's state → classes: the checkbox's, and its transition status. */
export function checkboxIndicatorStateMapping(
	state: CheckboxIndicatorState,
): StateAttributesMapping<CheckboxIndicatorState> {
	return { ...checkboxStateMapping(state), ...transitionStatusMapping };
}
