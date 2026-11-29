import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** Why a preview card skips its transitions (`data-instant`). */
export type PreviewCardInstantType = "dismiss" | "focus" | undefined;

/** The state of PreviewCard.Root, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardRootState {}

/** Why the preview card opened or closed. */
export type PreviewCardRootChangeEventReason =
	| typeof REASONS.triggerHover
	| typeof REASONS.triggerFocus
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type PreviewCardRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	PreviewCardRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of PreviewCard.Trigger, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardTriggerState {
	/** Whether the preview card is currently open and was opened by this trigger. */
	open: boolean;
}

/** The state of PreviewCard.Portal, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPortalState {}

/** The state of PreviewCard.Positioner, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPositionerState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: PreviewCardInstantType;
}

/** The state of PreviewCard.Popup, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardPopupState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether transitions should be skipped. */
	instant: PreviewCardInstantType;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of PreviewCard.Arrow, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardArrowState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** The state of PreviewCard.Backdrop, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardBackdropState {
	/** Whether the preview card is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of PreviewCard.Viewport, which its `render` snippet, `class` and `style` receive. */
export interface PreviewCardViewportState {
	/** The activation direction of the transitioned content. */
	activationDirection: string | undefined;
	/** Whether the viewport is currently transitioning between contents. */
	transitioning: boolean;
	/** Present if animations should be instant. */
	instant: PreviewCardInstantType;
}
