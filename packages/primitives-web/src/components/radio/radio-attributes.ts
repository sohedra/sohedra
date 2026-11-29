// Radio's styling hooks on the web: the data attributes its parts render, and how state maps to
// them.
import type { RadioIndicatorState, RadioRootState } from "@sohedra/primitives-core/radio";

import { fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The data attributes Radio.Root renders. */
export const RadioRootDataAttributes = {
	/** Present when the radio is checked. */
	checked: "data-checked",
	/** Present when the radio is not checked. */
	unchecked: "data-unchecked",
	/** Present when the radio is disabled. */
	disabled: "data-disabled",
	/** Present when the radio is readonly. */
	readonly: "data-readonly",
	/** Present when the radio is required. */
	required: "data-required",
	/** Present when the radio is in a valid state (when wrapped in Field.Root). */
	valid: "data-valid",
	/** Present when the radio is in an invalid state (when wrapped in Field.Root). */
	invalid: "data-invalid",
	/** Present when the radio has been touched (when wrapped in Field.Root). */
	touched: "data-touched",
	/** Present when the radio's value has changed (when wrapped in Field.Root). */
	dirty: "data-dirty",
	/** Present when the radio is checked (when wrapped in Field.Root). */
	filled: "data-filled",
	/** Present when the radio is focused (when wrapped in Field.Root). */
	focused: "data-focused",
} as const;

/** The data attributes Radio.Indicator renders. */
export const RadioIndicatorDataAttributes = {
	/** Present when the radio is checked. */
	checked: RadioRootDataAttributes.checked,
	/** Present when the radio is not checked. */
	unchecked: RadioRootDataAttributes.unchecked,
	/** Present when the radio is disabled. */
	disabled: RadioRootDataAttributes.disabled,
	/** Present when the radio is readonly. */
	readonly: RadioRootDataAttributes.readonly,
	/** Present when the radio is required. */
	required: RadioRootDataAttributes.required,
	/** Present when the radio indicator begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the radio indicator is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
	/** Present when the radio is in a valid state (when wrapped in Field.Root). */
	valid: RadioRootDataAttributes.valid,
	/** Present when the radio is in an invalid state (when wrapped in Field.Root). */
	invalid: RadioRootDataAttributes.invalid,
	/** Present when the radio has been touched (when wrapped in Field.Root). */
	touched: RadioRootDataAttributes.touched,
	/** Present when the radio's value has changed (when wrapped in Field.Root). */
	dirty: RadioRootDataAttributes.dirty,
	/** Present when the radio is checked (when wrapped in Field.Root). */
	filled: RadioRootDataAttributes.filled,
	/** Present when the radio is focused (when wrapped in Field.Root). */
	focused: RadioRootDataAttributes.focused,
} as const;

const CHECKED = { [RadioRootDataAttributes.checked]: "" };
const UNCHECKED = { [RadioRootDataAttributes.unchecked]: "" };

/** Radio state → data attributes: `data-checked` or `data-unchecked`, and the field's validity. */
export const radioStateMapping: StateAttributesMapping<RadioRootState> = {
	checked(value): Record<string, string> {
		return value ? CHECKED : UNCHECKED;
	},
	...fieldValidityMapping,
};

/** Radio.Indicator's state → data attributes: the radio's, and its transition status. */
export const radioIndicatorStateMapping: StateAttributesMapping<RadioIndicatorState> = {
	...radioStateMapping,
	...transitionStatusMapping,
};
