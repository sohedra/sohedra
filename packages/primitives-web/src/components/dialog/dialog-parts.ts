import { createDialogHandle, DialogHandle } from "@sohedra/primitives-core/dialog";

import DialogBackdrop from "./dialog-backdrop.svelte";
import DialogClose from "./dialog-close.svelte";
import DialogDescription from "./dialog-description.svelte";
import DialogPopup from "./dialog-popup.svelte";
import DialogPortal from "./dialog-portal.svelte";
import DialogRoot from "./dialog-root.svelte";
import DialogTitle from "./dialog-title.svelte";
import DialogTrigger from "./dialog-trigger.svelte";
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
	DialogRootComponent,
	DialogRootProps,
	DialogRootState,
	DialogTitleProps,
	DialogTitleState,
	DialogTriggerComponent,
	DialogTriggerProps,
	DialogTriggerState,
	DialogViewportProps,
	DialogViewportState,
} from "./dialog-types.js";
import DialogViewport from "./dialog-viewport.svelte";

/** Groups all parts of the dialog. Doesn't render its own HTML element. */
export const Root: DialogRootComponent = DialogRoot;
export declare namespace Root {
	export type State = DialogRootState;
	export type Props<Payload = unknown> = DialogRootProps<Payload>;
	export type Actions = DialogRootActions;
	export type ChangeEventReason = DialogRootChangeEventReason;
	export type ChangeEventDetails = DialogRootChangeEventDetails;
}

/** A button that opens the dialog. Renders a `<button>` element. */
export const Trigger: DialogTriggerComponent = DialogTrigger;
export declare namespace Trigger {
	export type State = DialogTriggerState;
	export type Props<Payload = unknown> = DialogTriggerProps<Payload>;
}

/**
 * A portal element that moves the popup to a different part of the DOM. By default, the portal
 * element is appended to `<body>`. Renders a `<div>` element.
 */
export const Portal = DialogPortal;
export declare namespace Portal {
	export type State = DialogPortalState;
	export type Props = DialogPortalProps;
}

/** A container for the dialog contents. Renders a `<div>` element. */
export const Popup = DialogPopup;
export declare namespace Popup {
	export type State = DialogPopupState;
	export type Props = DialogPopupProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = DialogBackdrop;
export declare namespace Backdrop {
	export type State = DialogBackdropState;
	export type Props = DialogBackdropProps;
}

/**
 * A positioning container for the dialog popup that can be made scrollable. Renders a `<div>`
 * element.
 */
export const Viewport = DialogViewport;
export declare namespace Viewport {
	export type State = DialogViewportState;
	export type Props = DialogViewportProps;
}

/** A heading that labels the dialog. Renders an `<h2>` element. */
export const Title = DialogTitle;
export declare namespace Title {
	export type State = DialogTitleState;
	export type Props = DialogTitleProps;
}

/** A paragraph with additional information about the dialog. Renders a `<p>` element. */
export const Description = DialogDescription;
export declare namespace Description {
	export type State = DialogDescriptionState;
	export type Props = DialogDescriptionProps;
}

/** A button that closes the dialog. Renders a `<button>` element. */
export const Close = DialogClose;
export declare namespace Close {
	export type State = DialogCloseState;
	export type Props = DialogCloseProps;
}

export { createDialogHandle as createHandle, DialogHandle as Handle };
