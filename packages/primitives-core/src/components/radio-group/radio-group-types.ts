import type { FieldRootState } from "../../foundation/form/index.js";
import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";

/** The state of RadioGroup, which its `render` snippet, `class` and `style` receive. */
export interface RadioGroupState extends FieldRootState {
	/** Whether the user should be unable to select a different radio button in the group. */
	readOnly: boolean;
	/** Whether the user must tick a radio button within the group before submitting a form. */
	required: boolean;
}

/** Why the group's value changed. */
export type RadioGroupChangeEventReason = typeof REASONS.none;
export type RadioGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	RadioGroupChangeEventReason | T["reasons"],
	{},
	T
>;
