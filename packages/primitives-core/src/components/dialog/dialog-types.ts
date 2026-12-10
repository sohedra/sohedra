import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/**
 * Which dialog a store backs: a plain dialog, an alert dialog (always modal, never dismissed by a
 * pointer), or a drawer (a dialog its parent counts among its nested drawers).
 */
export type DialogVariant = "dialog" | "alert-dialog" | "drawer";

/** The state of Dialog.Root, which its `render` snippet, `class` and `style` receive. */
export interface DialogRootState {}

/** Why the dialog opened or closed. */
export type DialogRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.closePress
	| typeof REASONS.focusOut
	| typeof REASONS.imperativeAction
	| typeof REASONS.none;

export type DialogRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	DialogRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

/** The state of Dialog.Trigger, which its `render` snippet, `class` and `style` receive. */
export interface DialogTriggerState {
	/** Whether the trigger is currently disabled. */
	disabled: boolean;
	/** Whether the dialog is currently open and was opened by this trigger. */
	open: boolean;
}

/** The state of Dialog.Portal, which its `render` snippet, `class` and `style` receive. */
export interface DialogPortalState {}

/** The state of Dialog.Popup, which its `render` snippet, `class` and `style` receive. */
export interface DialogPopupState {
	/** Whether the dialog is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the dialog is nested within a parent dialog. */
	nested: boolean;
	/** Whether the dialog has nested dialogs open. */
	nestedDialogOpen: boolean;
}

/** The state of Dialog.Backdrop, which its `render` snippet, `class` and `style` receive. */
export interface DialogBackdropState {
	/** Whether the dialog is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The state of Dialog.Viewport, which its `render` snippet, `class` and `style` receive. */
export interface DialogViewportState {
	/** Whether the dialog is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the dialog is nested within another dialog. */
	nested: boolean;
	/** Whether the dialog has nested dialogs open. */
	nestedDialogOpen: boolean;
}

/** The state of Dialog.Title, which its `render` snippet, `class` and `style` receive. */
export interface DialogTitleState {}
/** The state of Dialog.Description, which its `render` snippet, `class` and `style` receive. */
export interface DialogDescriptionState {}

/** The state of Dialog.Close, which its `render` snippet, `class` and `style` receive. */
export interface DialogCloseState {
	/** Whether the button is currently disabled. */
	disabled: boolean;
}
