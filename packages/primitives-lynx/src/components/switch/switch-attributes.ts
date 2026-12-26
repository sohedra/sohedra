// Switch's styling hooks on Lynx: the classes its parts render, and how state maps to
// them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { SwitchRootState } from "./switch-types.js";

/** The classes Switch.Root renders. */
export const SwitchRootClasses = {
	/** Present when the switch is checked. */
	checked: "ui-checked",
	/** Present when the switch is not checked. */
	unchecked: "ui-unchecked",
	/** Present when the switch is disabled. */
	disabled: "ui-disabled",
	/** Present when the switch is readonly. */
	readonly: "ui-readonly",
	/** Present when the switch is required. */
	required: "ui-required",
	/** Present when the switch is in a valid state (when wrapped in Field.Root). */
	valid: "ui-valid",
	/** Present when the switch is in an invalid state (when wrapped in Field.Root). */
	invalid: "ui-invalid",
	/** Present when the switch has been touched (when wrapped in Field.Root). */
	touched: "ui-touched",
	/** Present when the switch's value has changed (when wrapped in Field.Root). */
	dirty: "ui-dirty",
	/** Present when the switch is active (when wrapped in Field.Root). */
	filled: "ui-filled",
	/** Present when the switch is focused (when wrapped in Field.Root). */
	focused: "ui-focused",
} as const;

/** The classes Switch.Thumb renders: the same as the root's. */
export const SwitchThumbClasses = SwitchRootClasses;

/** Switch state → classes, for both parts. */
export const switchStateMapping: StateAttributesMapping<SwitchRootState> = {
	checked(value): string {
		return value ? SwitchRootClasses.checked : SwitchRootClasses.unchecked;
	},
	valid(value): string | null {
		if (value === null) return null;
		return value ? SwitchRootClasses.valid : SwitchRootClasses.invalid;
	},
};
