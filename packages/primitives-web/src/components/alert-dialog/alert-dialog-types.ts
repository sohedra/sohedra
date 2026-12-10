import type { AlertDialogHandle } from "@sohedra/primitives-core/alert-dialog";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";

import type { ConstructorOptions } from "../../foundation/kernel/index.js";
import type {
	DialogBackdropProps,
	DialogBackdropState as AlertDialogBackdropState,
	DialogCloseProps,
	DialogCloseState as AlertDialogCloseState,
	DialogDescriptionProps,
	DialogDescriptionState as AlertDialogDescriptionState,
	DialogPopupProps,
	DialogPopupState as AlertDialogPopupState,
	DialogPortalProps,
	DialogPortalState as AlertDialogPortalState,
	DialogRootActions,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
	DialogRootProps,
	DialogRootState,
	DialogTitleProps,
	DialogTitleState as AlertDialogTitleState,
	DialogTriggerProps,
	DialogTriggerState as AlertDialogTriggerState,
	DialogViewportProps,
	DialogViewportState as AlertDialogViewportState,
} from "../dialog/index.js";

// The states of the parts borrowed from Dialog, under AlertDialog's names.
export type {
	AlertDialogBackdropState,
	AlertDialogCloseState,
	AlertDialogDescriptionState,
	AlertDialogPopupState,
	AlertDialogPortalState,
	AlertDialogTitleState,
	AlertDialogViewportState,
	AlertDialogTriggerState,
};

export type { AlertDialogHandle };

export type AlertDialogRootChangeEventReason = DialogRootChangeEventReason;
export type AlertDialogRootChangeEventDetails = DialogRootChangeEventDetails;
export type AlertDialogRootActions = DialogRootActions;

export interface AlertDialogRootProps<Payload = unknown> extends Omit<
	DialogRootProps<Payload>,
	"modal" | "disablePointerDismissal" | "onOpenChange" | "handle"
> {
	/** Event handler called when the alert dialog is opened or closed. */
	onOpenChange?:
		| ((open: boolean, eventDetails: AlertDialogRootChangeEventDetails) => void)
		| undefined;
	/**
	 * A handle to associate the alert dialog with a trigger.
	 * If specified, allows external triggers to control the alert dialog's open state.
	 * Can be created with the AlertDialog.createHandle() method.
	 */
	handle?: AlertDialogHandle<Payload> | undefined;
}

/** AlertDialog.Root as a component type, generic over the payload. */
export interface AlertDialogRootComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<AlertDialogRootProps<Payload>>,
	): SvelteComponent<AlertDialogRootProps<Payload>> & {
		$$bindings?: "open";
	} & AlertDialogRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: AlertDialogRootProps<Payload>,
	): ReturnType<Component<AlertDialogRootProps<Payload>, AlertDialogRootActions>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "open";
}

export interface AlertDialogTriggerProps<Payload = unknown> extends Omit<
	DialogTriggerProps<Payload>,
	"handle"
> {
	/**
	 * A handle to associate the trigger with an alert dialog.
	 * Can be created with the AlertDialog.createHandle() method.
	 */
	handle?: AlertDialogHandle<Payload> | undefined;
}

/** AlertDialog.Trigger as a component type, generic over the payload. */
export interface AlertDialogTriggerComponent {
	new <Payload = unknown>(
		options: ConstructorOptions<AlertDialogTriggerProps<Payload>>,
	): SvelteComponent<AlertDialogTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: AlertDialogTriggerProps<Payload>,
	): ReturnType<Component<AlertDialogTriggerProps<Payload>>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "ref";
}

export type AlertDialogBackdropProps = DialogBackdropProps;
export type AlertDialogCloseProps = DialogCloseProps;
export type AlertDialogDescriptionProps = DialogDescriptionProps;
export type AlertDialogPopupProps = DialogPopupProps;
export type AlertDialogPortalProps = DialogPortalProps;
export type AlertDialogTitleProps = DialogTitleProps;
export type AlertDialogViewportProps = DialogViewportProps;

/** The state of AlertDialog.Root, which its `render` snippet, `class` and `style` receive. */
export type AlertDialogRootState = DialogRootState;
