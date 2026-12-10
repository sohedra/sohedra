import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";

/** The state of Toggle, which its `render` snippet, `class` and `style` receive. */
export interface ToggleState {
	/** Whether the toggle should ignore user interaction. */
	disabled: boolean;
	/** Whether the toggle is currently pressed. */
	pressed: boolean;
}

/** Why the toggle's pressed state changed. */
export type ToggleChangeEventReason = typeof REASONS.none;
export type ToggleChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	ToggleChangeEventReason | T["reasons"],
	{},
	T
>;

/**
 * What a toggle registers as a roving item: a toolbar leaves an item out of its navigation when
 * it is disabled and not focusable when disabled.
 */
export interface ToggleItemMetadata {
	/** Whether the toggle is disabled. */
	readonly disabled: boolean;
	/** Whether the toggle stays focusable while disabled: never, as it is natively disabled. */
	readonly focusableWhenDisabled: boolean;
}
