import type {
	ChangeEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";

/** The state of ToggleGroup, which its `render` snippet, `class` and `style` receive. */
export interface ToggleGroupState {
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/**
	 * When `false` only one item in the group can be pressed. If any item in the group becomes
	 * pressed, the others will become unpressed. When `true` multiple items can be pressed.
	 */
	multiple: boolean;
	/** The orientation of the toggle group. */
	orientation: Orientation;
}

/** Why the group's value changed. */
export type ToggleGroupChangeEventReason = typeof REASONS.none;
export type ToggleGroupChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ToggleGroupChangeEventReason | T["reasons"],
	{},
	T
>;
