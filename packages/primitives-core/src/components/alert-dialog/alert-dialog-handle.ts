import { DialogHandle } from "../dialog/index.js";

/**
 * Controls an Alert Dialog imperatively and associates detached `AlertDialog.Trigger` components
 * with an `AlertDialog.Root`: pass it to the `handle` prop of the root and of triggers rendered
 * outside it. The imperative methods take effect only while a root using this handle is mounted.
 */
export class AlertDialogHandle<Payload = unknown> extends DialogHandle<Payload> {
	// Type-only: keeps this handle type distinct from `DialogHandle`, so one isn't passed for the
	// other.
	declare private readonly __alertDialogBrand: never;
}

/**
 * Creates a new handle to connect an AlertDialog.Root with detached AlertDialog.Trigger
 * components.
 */
export function createAlertDialogHandle<Payload = unknown>(): AlertDialogHandle<Payload> {
	return new AlertDialogHandle<Payload>();
}
