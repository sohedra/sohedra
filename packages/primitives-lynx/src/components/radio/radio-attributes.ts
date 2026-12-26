// Radio's styling hooks on Lynx: the classes its parts render, and how state maps to
// them.
import type { RadioIndicatorState, RadioRootState } from "@sohedra/primitives-core/radio";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The classes Radio.Root renders. */
export const RadioRootClasses = {
	/** Present when the radio is checked. */
	checked: "ui-checked",
	/** Present when the radio is not checked. */
	unchecked: "ui-unchecked",
	/** Present when the radio is disabled. */
	disabled: "ui-disabled",
	/** Present when the radio is readonly. */
	readonly: "ui-readonly",
	/** Present when the radio is required. */
	required: "ui-required",
	/** Present when the radio is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the radio is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the radio has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the radio's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the radio is checked (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the radio is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes Radio.Indicator renders. */
export const RadioIndicatorClasses = {
	/** Present when the radio is checked. */
	checked: RadioRootClasses.checked,
	/** Present when the radio is not checked. */
	unchecked: RadioRootClasses.unchecked,
	/** Present when the radio is disabled. */
	disabled: RadioRootClasses.disabled,
	/** Present when the radio is readonly. */
	readonly: RadioRootClasses.readonly,
	/** Present when the radio is required. */
	required: RadioRootClasses.required,
	/** Present when the radio indicator begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the radio indicator is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
	/** Present when the radio is in a valid state (when wrapped in Field.Root). */
	valid: RadioRootClasses.valid,
	/** Present when the radio is in an invalid state (when wrapped in Field.Root). */
	invalid: RadioRootClasses.invalid,
	/** Present when the radio has been touched (when wrapped in Field.Root). */
	touched: RadioRootClasses.touched,
	/** Present when the radio's value has changed (when wrapped in Field.Root). */
	dirty: RadioRootClasses.dirty,
	/** Present when the radio is checked (when wrapped in Field.Root). */
	filled: RadioRootClasses.filled,
	/** Present when the radio is focused (when wrapped in Field.Root). */
	focused: RadioRootClasses.focused,
} as const;

/** Radio state → classes: `ui-checked` or `ui-unchecked`, and the field's validity. */
export const radioStateMapping: StateAttributesMapping<RadioRootState> = {
	checked(value): string {
		return value ? RadioRootClasses.checked : RadioRootClasses.unchecked;
	},
	...fieldValidityMapping,
};

/** Radio.Indicator's state → classes: the radio's, and its transition status. */
export const radioIndicatorStateMapping: StateAttributesMapping<RadioIndicatorState> = {
	...radioStateMapping,
	...transitionStatusMapping,
};
