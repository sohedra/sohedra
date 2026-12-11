import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { PopupStoreProps, PopupStoreDeps } from "../../foundation/popup/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { DialogHandle } from "./dialog-handle.js";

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

/** A press outside the dialog's popup, as the platform saw it. */
export interface DialogOutsidePress {
	/** A press with the main button, or a tap with a single finger. */
	readonly primary: boolean;
	/** Whether the dialog renders a backdrop (its Backdrop part, or a modal's internal one). */
	readonly hasBackdrop: boolean;
	/**
	 * Whether the press landed on the dialog's own backdrop, or on an element around the popup
	 * that isn't a portal (a Viewport).
	 */
	readonly onOwnBackdrop: boolean;
}

/** What a dialog is in when an outside press comes. */
export interface DialogPressContext {
	/** Whether outside presses are turned off for now (a drawer's swipe-area gesture). */
	readonly suspended: boolean;
	/** Whether no dialog nested in this one is open. */
	readonly topmost: boolean;
	/** Whether pointer dismissal is disabled. */
	readonly disablePointerDismissal: boolean;
	/** The dialog's modality. */
	readonly modal: boolean | "trap-focus";
}

/** The Dialog.Root props the store reads. The `open` binding is one of the deps. */
export interface DialogStoreProps<Payload, T extends PlatformTypes> extends PopupStoreProps<
	DialogRootChangeEventDetails<T>
> {
	/** The `modal` prop: whether the dialog is modal, or only traps focus. */
	readonly modal: boolean | "trap-focus" | undefined;
	/** The `disablePointerDismissal` prop. */
	readonly disablePointerDismissal: boolean | undefined;
	/** The handle that controls the dialog and its detached triggers. */
	readonly handle?: DialogHandle<Payload> | undefined;
}

/** What a dialog's parent reads of it: how many dialogs, and drawers, are open from it down. */
export interface DialogNestedView {
	/** The open dialogs from this one down, itself included (0 while it is closed). */
	openDialogs(): number;
	/** How many of them are drawers. */
	openDrawers(): number;
	/** The parent's {@link DialogParentView.nestedSession} when this one opened. */
	session(): number | null;
}

/**
 * The dialog a dialog is nested in (rendered inside its Root), as the nested one sees it: the
 * nested one registers its view there, which counts it.
 */
export interface DialogParentView {
	/** Registers a nested dialog's view; returns its release. */
	registerNested(view: DialogNestedView): () => void;
	/**
	 * Which opening a nested dialog that opens now belongs to: it counts only within it. `null`
	 * while closed and unmounted, so a dialog that opens then never counts.
	 */
	readonly nestedSession: number | null;
}

/** What a dialog is given once, from around its Root. The `open` binding is one of them. */
export interface DialogStoreDeps<
	T extends PlatformTypes = PlatformTypes,
> extends PopupStoreDeps<T> {
	/** The dialog this one is nested in, which counts it. */
	readonly parent?: DialogParentView | null | undefined;
	/** The dialog's node in the popup tree, which popups nested in it are children of. */
	readonly nodeId: string;
	/** The node of the popup or dialog this one is rendered in, its parent in the tree. */
	readonly parentNodeId: string | null;
	/**
	 * Which dialog the store backs.
	 * @default 'dialog'
	 */
	readonly variant?: DialogVariant | undefined;
}

export type Details<T extends PlatformTypes> = DialogRootChangeEventDetails<T>;
