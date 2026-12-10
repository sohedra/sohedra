// Checkbox's styling hooks on the web: the data attributes its parts render, and how state maps to
// them.
import type { CheckboxIndicatorState, CheckboxRootState } from "@sohedra/primitives-core/checkbox";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The data attributes Checkbox.Root renders. */
export const CheckboxRootDataAttributes = {
	/** Present when the checkbox is checked. */
	checked: "data-checked",
	/** Present when the checkbox is not checked. */
	unchecked: "data-unchecked",
	/** Present when the checkbox is in an indeterminate state. */
	indeterminate: "data-indeterminate",
	/** Present when the checkbox is disabled. */
	disabled: "data-disabled",
	/** Present when the checkbox is readonly. */
	readonly: "data-readonly",
	/** Present when the checkbox is required. */
	required: "data-required",
	/** Present when the checkbox is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the checkbox is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the checkbox has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the checkbox's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the checkbox is checked (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the checkbox is focused (when wrapped in Field.Root). */
	focused: "data-focused",
} as const;

/** The data attributes Checkbox.Indicator renders. */
export const CheckboxIndicatorDataAttributes = {
	/** Present when the checkbox is checked. */
	checked: CheckboxRootDataAttributes.checked,
	/** Present when the checkbox is not checked. */
	unchecked: CheckboxRootDataAttributes.unchecked,
	/** Present when the checkbox is in an indeterminate state. */
	indeterminate: CheckboxRootDataAttributes.indeterminate,
	/** Present when the checkbox is disabled. */
	disabled: CheckboxRootDataAttributes.disabled,
	/** Present when the checkbox is readonly. */
	readonly: CheckboxRootDataAttributes.readonly,
	/** Present when the checkbox is required. */
	required: CheckboxRootDataAttributes.required,
	/** Present when the checkbox indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the checkbox indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Present when the checkbox is in a valid state (when wrapped in Field.Root). */
	valid: CheckboxRootDataAttributes.valid,
	/** Present when the checkbox is in an invalid state (when wrapped in Field.Root). */
	invalid: CheckboxRootDataAttributes.invalid,
	/** Present when the checkbox has been touched (when wrapped in Field.Root). */
	touched: CheckboxRootDataAttributes.touched,
	/** Present when the checkbox's value has changed (when wrapped in Field.Root). */
	dirty: CheckboxRootDataAttributes.dirty,
	/** Present when the checkbox is checked (when wrapped in Field.Root). */
	filled: CheckboxRootDataAttributes.filled,
	/** Present when the checkbox is focused (when wrapped in Field.Root). */
	focused: CheckboxRootDataAttributes.focused,
} as const;

/** Present on a parent checkbox: the one that ticks its group's children. */
export const PARENT_CHECKBOX_ATTRIBUTE = "data-parent";

const CHECKED = { [CheckboxRootDataAttributes.checked]: "" };
const UNCHECKED = { [CheckboxRootDataAttributes.unchecked]: "" };

/**
 * Checkbox state → data attributes: `data-checked` or `data-unchecked` unless the checkbox is
 * indeterminate (`data-indeterminate` then), and the field's validity. A function of the state,
 * because what `checked` renders depends on `indeterminate`.
 */
export function checkboxStateMapping(
	state: CheckboxRootState,
): StateAttributesMapping<CheckboxRootState> {
	return {
		checked(value): Record<string, string> {
			if (state.indeterminate) {
				return {};
			}
			return value ? CHECKED : UNCHECKED;
		},
		...fieldValidityMapping,
	};
}

/** Checkbox.Indicator's state → data attributes: the checkbox's, and its transition status. */
export function checkboxIndicatorStateMapping(
	state: CheckboxIndicatorState,
): StateAttributesMapping<CheckboxIndicatorState> {
	return { ...checkboxStateMapping(state), ...transitionStatusMapping };
}
