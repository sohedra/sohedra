import type { AlertDialogHandle } from "@sohedra/primitives-core/alert-dialog";
import type { Component, ComponentInternals, SvelteComponent } from "svelte";

import type { ConstructorOptions } from "../../foundation/kernel/index.js";
import type {
	DialogBackdropProps,
	DialogBackdropState,
	DialogCloseProps,
	DialogCloseState,
	DialogDescriptionProps,
	DialogDescriptionState,
	DialogPopupProps,
	DialogPopupState,
	DialogPortalProps,
	DialogPortalState,
	DialogRootActions,
	DialogRootChangeEventDetails,
	DialogRootChangeEventReason,
	DialogRootProps,
	DialogRootState,
	DialogTitleProps,
	DialogTitleState,
	DialogTriggerProps,
	DialogTriggerState,
	DialogViewportProps,
	DialogViewportState,
} from "../dialog/index.js";

export type { AlertDialogHandle };

export type AlertDialogRootState = DialogRootState;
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

export interface AlertDialogTriggerState extends DialogTriggerState {}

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
export type AlertDialogBackdropState = DialogBackdropState;
export type AlertDialogCloseProps = DialogCloseProps;
export type AlertDialogCloseState = DialogCloseState;
export type AlertDialogDescriptionProps = DialogDescriptionProps;
export type AlertDialogDescriptionState = DialogDescriptionState;
export type AlertDialogPopupProps = DialogPopupProps;
export type AlertDialogPopupState = DialogPopupState;
export type AlertDialogPortalProps = DialogPortalProps;
export type AlertDialogPortalState = DialogPortalState;
export type AlertDialogTitleProps = DialogTitleProps;
export type AlertDialogTitleState = DialogTitleState;
export type AlertDialogViewportProps = DialogViewportProps;
export type AlertDialogViewportState = DialogViewportState;
