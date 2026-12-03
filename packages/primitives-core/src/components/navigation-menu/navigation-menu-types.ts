import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { Align, Side } from "../../foundation/position/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The direction another trigger was activated from (`data-activation-direction`). */
export type NavigationMenuActivationDirection = "left" | "right" | "up" | "down" | null;

/** The axis a navigation menu's items are laid out along. */
export type NavigationMenuOrientation = "horizontal" | "vertical";

/** The state of NavigationMenu.Root, which its `render` snippet, `class` and `style` receive. */
export interface NavigationMenuRootState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** Whether the navigation menu is nested. */
	nested: boolean;
}

/** Why the navigation menu opened or closed. */
export type NavigationMenuRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.triggerHover
	| typeof REASONS.outsidePress
	| typeof REASONS.listNavigation
	| typeof REASONS.focusOut
	| typeof REASONS.escapeKey
	| typeof REASONS.linkPress
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type NavigationMenuRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	NavigationMenuRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of NavigationMenu.List. */
export interface NavigationMenuListState {
	/** If `true`, the popup is open. */
	open: boolean;
}

/** The state of NavigationMenu.Item. */
export interface NavigationMenuItemState {}

/** The state of NavigationMenu.Trigger. */
export interface NavigationMenuTriggerState {
	/** If `true`, the popup is open and the item is active. */
	open: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
}

/** The state of NavigationMenu.Content. */
export interface NavigationMenuContentState {
	/** If `true`, the component is open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** The direction of the activation. */
	activationDirection: NavigationMenuActivationDirection;
}

/** The state of NavigationMenu.Link. */
export interface NavigationMenuLinkState {
	/** Whether the link is the currently active page. */
	active: boolean;
}

/** The state of NavigationMenu.Icon. */
export interface NavigationMenuIconState {
	/** Whether the navigation menu is open and the item is active. */
	open: boolean;
}

/** The state of NavigationMenu.Portal. */
export interface NavigationMenuPortalState {}

/** The state of NavigationMenu.Positioner. */
export interface NavigationMenuPositionerState {
	/** Whether the navigation menu is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Whether CSS transitions should be disabled. */
	instant: boolean;
}

/** The state of NavigationMenu.Viewport. */
export interface NavigationMenuViewportState {}

/** The state of NavigationMenu.Popup. */
export interface NavigationMenuPopupState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** The transition status of the popup. */
	transitionStatus: TransitionStatus;
	/** The side of the anchor the popup is positioned on. */
	side: Side;
	/** The alignment of the popup relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
}

/** The state of NavigationMenu.Backdrop. */
export interface NavigationMenuBackdropState {
	/** If `true`, the popup is open. */
	open: boolean;
	/** The transition status of the popup. */
	transitionStatus: TransitionStatus;
}

/** The state of NavigationMenu.Arrow. */
export interface NavigationMenuArrowState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}
