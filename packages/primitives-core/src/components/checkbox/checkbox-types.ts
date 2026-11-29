import type { FieldRootState } from "../../foundation/form/index.js";
import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The state of Checkbox.Root, which its `render` snippet, `class` and `style` receive. */
export interface CheckboxRootState extends FieldRootState {
	/** Whether the checkbox is currently ticked. */
	checked: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to tick or untick the checkbox. */
	readOnly: boolean;
	/** Whether the user must tick the checkbox before submitting a form. */
	required: boolean;
	/** Whether the checkbox is in a mixed state: neither ticked, nor unticked. */
	indeterminate: boolean;
}

/** Checkbox.Indicator's state: the checkbox's, and where its transition is. */
export interface CheckboxIndicatorState extends CheckboxRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the checkbox changed. */
export type CheckboxRootChangeEventReason = typeof REASONS.none;
export type CheckboxRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CheckboxRootChangeEventReason | T["reasons"],
	{},
	T
>;
