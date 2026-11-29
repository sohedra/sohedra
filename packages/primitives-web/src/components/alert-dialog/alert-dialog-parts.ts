// AlertDialog's namespace: Dialog's parts under AlertDialog's names, with its own Root.
import { AlertDialogHandle, createAlertDialogHandle } from "@sohedra/primitives-core/alert-dialog";

import AlertDialogBackdrop from "./alert-dialog-backdrop.svelte";
import AlertDialogClose from "./alert-dialog-close.svelte";
import AlertDialogDescription from "./alert-dialog-description.svelte";
import AlertDialogPopup from "./alert-dialog-popup.svelte";
import AlertDialogPortal from "./alert-dialog-portal.svelte";
import AlertDialogRoot from "./alert-dialog-root.svelte";
import AlertDialogTitle from "./alert-dialog-title.svelte";
import AlertDialogTrigger from "./alert-dialog-trigger.svelte";
import type {
	AlertDialogBackdropProps,
	AlertDialogBackdropState,
	AlertDialogCloseProps,
	AlertDialogCloseState,
	AlertDialogDescriptionProps,
	AlertDialogDescriptionState,
	AlertDialogPopupProps,
	AlertDialogPopupState,
	AlertDialogPortalProps,
	AlertDialogPortalState,
	AlertDialogRootActions,
	AlertDialogRootChangeEventDetails,
	AlertDialogRootChangeEventReason,
	AlertDialogRootComponent,
	AlertDialogRootProps,
	AlertDialogRootState,
	AlertDialogTitleProps,
	AlertDialogTitleState,
	AlertDialogTriggerComponent,
	AlertDialogTriggerProps,
	AlertDialogTriggerState,
	AlertDialogViewportProps,
	AlertDialogViewportState,
} from "./alert-dialog-types.js";
import AlertDialogViewport from "./alert-dialog-viewport.svelte";

/** Groups all parts of the alert dialog. Doesn't render its own HTML element. */
export const Root: AlertDialogRootComponent = AlertDialogRoot;
export declare namespace Root {
	export type State = AlertDialogRootState;
	export type Props<Payload = unknown> = AlertDialogRootProps<Payload>;
	export type Actions = AlertDialogRootActions;
	export type ChangeEventReason = AlertDialogRootChangeEventReason;
	export type ChangeEventDetails = AlertDialogRootChangeEventDetails;
}

/** A button that opens the alert dialog. Renders a `<button>` element. */
export const Trigger: AlertDialogTriggerComponent = AlertDialogTrigger;
export declare namespace Trigger {
	export type State = AlertDialogTriggerState;
	export type Props<Payload = unknown> = AlertDialogTriggerProps<Payload>;
}

/**
 * A portal element that moves the popup to a different part of the DOM. By default, the portal
 * element is appended to `<body>`. Renders a `<div>` element.
 */
export const Portal = AlertDialogPortal;
export declare namespace Portal {
	export type State = AlertDialogPortalState;
	export type Props = AlertDialogPortalProps;
}

/** A container for the alert dialog contents. Renders a `<div>` element. */
export const Popup = AlertDialogPopup;
export declare namespace Popup {
	export type State = AlertDialogPopupState;
	export type Props = AlertDialogPopupProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = AlertDialogBackdrop;
export declare namespace Backdrop {
	export type State = AlertDialogBackdropState;
	export type Props = AlertDialogBackdropProps;
}

/**
 * A positioning container for the alert dialog popup that can be made scrollable. Renders a
 * `<div>` element.
 */
export const Viewport = AlertDialogViewport;
export declare namespace Viewport {
	export type State = AlertDialogViewportState;
	export type Props = AlertDialogViewportProps;
}

/** A heading that labels the alert dialog. Renders an `<h2>` element. */
export const Title = AlertDialogTitle;
export declare namespace Title {
	export type State = AlertDialogTitleState;
	export type Props = AlertDialogTitleProps;
}

/** A paragraph with additional information about the alert dialog. Renders a `<p>` element. */
export const Description = AlertDialogDescription;
export declare namespace Description {
	export type State = AlertDialogDescriptionState;
	export type Props = AlertDialogDescriptionProps;
}

/** A button that closes the alert dialog. Renders a `<button>` element. */
export const Close = AlertDialogClose;
export declare namespace Close {
	export type State = AlertDialogCloseState;
	export type Props = AlertDialogCloseProps;
}

export { createAlertDialogHandle as createHandle, AlertDialogHandle as Handle };
