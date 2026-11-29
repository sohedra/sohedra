import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** Why a tooltip skips its transitions (`data-instant`). */
export type TooltipInstantType = "delay" | "dismiss" | "focus" | undefined;

/** The axis a tooltip follows the cursor on. */
export type TooltipTrackCursorAxis = "none" | "x" | "y" | "both";

/** The state of Tooltip.Root, which its `render` snippet, `class` and `style` receive. */
export interface TooltipRootState {}

/** Why the tooltip opened or closed. */
export type TooltipRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.disabled
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type TooltipRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	TooltipRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of Tooltip.Provider: it has no fields. */
export interface TooltipProviderState {}

/** The state of Tooltip.Trigger, which its `render` snippet, `class` and `style` receive. */
export interface TooltipTriggerState {
	/** Whether the tooltip is currently open and was opened by this trigger. */
	open: boolean;
}

/** The state of Tooltip.Portal, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPortalState {}

/** The state of Tooltip.Positioner, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPositionerState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: string | undefined;
}

/** The state of Tooltip.Popup, which its `render` snippet, `class` and `style` receive. */
export interface TooltipPopupState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether transitions should be skipped. */
	instant: TooltipInstantType;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Tooltip.Arrow, which its `render` snippet, `class` and `style` receive. */
export interface TooltipArrowState {
	/** Whether the tooltip is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
	/** Whether transitions should be skipped. */
	instant: TooltipInstantType;
}

/** The state of Tooltip.Viewport, which its `render` snippet, `class` and `style` receive. */
export interface TooltipViewportState {
	/** The activation direction of the transitioned content. */
	activationDirection: string | undefined;
	/** Whether the viewport is currently transitioning between contents. */
	transitioning: boolean;
	/** Present if animations should be instant. */
	instant: TooltipInstantType;
}
