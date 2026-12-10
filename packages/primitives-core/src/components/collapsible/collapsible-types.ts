import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The state of Collapsible.Root, which its `render` snippet, `class` and `style` receive. */
export interface CollapsibleRootState {
	/** Whether the collapsible panel is currently open. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Collapsible.Trigger's state: the same as the root's. */
export interface CollapsibleTriggerState extends CollapsibleRootState {}

/** Collapsible.Panel's state: the root's, with the panel's own transition status. */
export interface CollapsiblePanelState extends CollapsibleRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Why the collapsible opened or closed. */
export type CollapsibleRootChangeEventReason = typeof REASONS.triggerPress | typeof REASONS.none;
export type CollapsibleRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	CollapsibleRootChangeEventReason | T["reasons"],
	{},
	T
>;

/** A panel's size, `undefined` on an axis that is `auto` (or, measured, not known). */
export interface PanelDimensions {
	readonly height: number | undefined;
	readonly width: number | undefined;
}

/**
 * One motion of a panel: an open or a close that may be animating now. The platform waits for it
 * to end and hands it back to `motionSettled`; only its identity counts.
 */
export interface PanelMotion {
	readonly status: TransitionStatus;
	readonly size: PanelDimensions;
}
