import type { SwipeDirection } from "../../foundation/gesture/index.js";
import type { ChangeEventDetails, REASONS, PlatformTypes } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** The direction a drawer is swiped in to dismiss it. */
export type DrawerSwipeDirection = SwipeDirection;

/**
 * A position the drawer can rest at: a number between 0 and 1 is a fraction of the viewport
 * height, a number above 1 a height in pixels, and a string a length in `px` or `rem`.
 */
export type DrawerSnapPoint = number | string;

export interface DrawerRootState {}

export type DrawerRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.closeWatcher
	| typeof REASONS.closePress
	| typeof REASONS.focusOut
	| typeof REASONS.imperativeAction
	| typeof REASONS.swipe
	| typeof REASONS.none;

export type DrawerRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	DrawerRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

export type DrawerRootSnapPointChangeEventReason = DrawerRootChangeEventReason;

export type DrawerRootSnapPointChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	DrawerRootSnapPointChangeEventReason | T["reasons"],
	{},
	T
>;

export interface DrawerPopupState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the active snap point is the full-height expanded state. */
	expanded: boolean;
	/** Whether the drawer is nested within a parent drawer. */
	nested: boolean;
	/** Whether the drawer has nested drawers open. */
	nestedDrawerOpen: boolean;
	/** Whether a nested drawer is currently being swiped. */
	nestedDrawerSwiping: boolean;
	/** The swipe direction used to dismiss the drawer. */
	swipeDirection: DrawerSwipeDirection;
	/** Whether the drawer is being swiped. */
	swiping: boolean;
}

export interface DrawerBackdropState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

export interface DrawerViewportState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the drawer is nested within another drawer. */
	nested: boolean;
	/** Whether the drawer has nested drawers open. */
	nestedDialogOpen: boolean;
}

export interface DrawerSwipeAreaState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** Whether the swipe area is currently being swiped. */
	swiping: boolean;
	/** The swipe direction that opens the drawer. */
	swipeDirection: DrawerSwipeDirection;
	/** Whether the swipe area is disabled. */
	disabled: boolean;
}

export interface DrawerIndentState {
	/** Whether any drawer within the provider is open. */
	active: boolean;
}

export interface DrawerIndentBackgroundState {
	/** Whether any drawer within the provider is open. */
	active: boolean;
}

export interface DrawerContentState {}
export interface DrawerProviderState {}
export interface DrawerVirtualKeyboardProviderState {}
