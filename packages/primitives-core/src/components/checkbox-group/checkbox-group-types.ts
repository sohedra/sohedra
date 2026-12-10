import type { FieldRootState } from "../../foundation/form/index.js";
import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";

/** The state of CheckboxGroup, which its `render` snippet, `class` and `style` receive. */
export interface CheckboxGroupState extends FieldRootState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** Why the group's value changed. */
export type CheckboxGroupChangeEventReason = typeof REASONS.none;
export type CheckboxGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CheckboxGroupChangeEventReason | T["reasons"],
	{},
	T
>;
