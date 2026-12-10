import ToastAction from "./toast-action.svelte";
import ToastArrow from "./toast-arrow.svelte";
import ToastClose from "./toast-close.svelte";
import ToastContent from "./toast-content.svelte";
import ToastDescription from "./toast-description.svelte";
import ToastPortal from "./toast-portal.svelte";
import ToastPositioner from "./toast-positioner.svelte";
import ToastProvider from "./toast-provider.svelte";
import ToastRoot from "./toast-root.svelte";
import ToastTitle from "./toast-title.svelte";
import type {
	ToastActionProps,
	ToastActionState,
	ToastArrowProps,
	ToastArrowState,
	ToastCloseProps,
	ToastCloseState,
	ToastContentProps,
	ToastContentState,
	ToastDescriptionProps,
	ToastDescriptionState,
	ToastPortalProps,
	ToastPortalState,
	ToastPositionerProps,
	ToastPositionerState,
	ToastProviderProps,
	ToastProviderState,
	ToastRootProps,
	ToastRootState,
	ToastRootToastObject,
	ToastTitleProps,
	ToastTitleState,
	ToastViewportProps,
	ToastViewportState,
} from "./toast-types.js";
import ToastViewport from "./toast-viewport.svelte";

/** Provides a context for creating and managing toasts. Renders no element. */
export const Provider = ToastProvider;
export declare namespace Provider {
	export type State = ToastProviderState;
	export type Props = ToastProviderProps;
}

/** A container viewport for toasts. Renders a `<div>` element. */
export const Viewport = ToastViewport;
export declare namespace Viewport {
	export type State = ToastViewportState;
	export type Props = ToastViewportProps;
}

/** Groups all parts of an individual toast. Renders a `<div>` element. */
export const Root = ToastRoot;
export declare namespace Root {
	// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
	export type ToastObject<Data extends object = any> = ToastRootToastObject<Data>;
	export type State = ToastRootState;
	export type Props = ToastRootProps;
}

/** A container for the contents of a toast. Renders a `<div>` element. */
export const Content = ToastContent;
export declare namespace Content {
	export type State = ToastContentState;
	export type Props = ToastContentProps;
}

/** A description that describes the toast. Renders a `<p>` element. */
export const Description = ToastDescription;
export declare namespace Description {
	export type State = ToastDescriptionState;
	export type Props = ToastDescriptionProps;
}

/** A title that labels the toast. Renders an `<h2>` element. */
export const Title = ToastTitle;
export declare namespace Title {
	export type State = ToastTitleState;
	export type Props = ToastTitleProps;
}

/** Closes the toast when clicked. Renders a `<button>` element. */
export const Close = ToastClose;
export declare namespace Close {
	export type State = ToastCloseState;
	export type Props = ToastCloseProps;
}

/** Performs an action when clicked. Renders a `<button>` element. */
export const Action = ToastAction;
export declare namespace Action {
	export type State = ToastActionState;
	export type Props = ToastActionProps;
}

/** A portal element that moves the viewport to a different part of the DOM. Renders a `<div>` element. */
export const Portal = ToastPortal;
export declare namespace Portal {
	export type State = ToastPortalState;
	export type Props = ToastPortalProps;
}

/** Positions the toast against the anchor. Renders a `<div>` element. */
export const Positioner = ToastPositioner;
export declare namespace Positioner {
	export type State = ToastPositionerState;
	export type Props = ToastPositionerProps;
}

/** Displays an element positioned against the toast anchor. Renders a `<div>` element. */
export const Arrow = ToastArrow;
export declare namespace Arrow {
	export type State = ToastArrowState;
	export type Props = ToastArrowProps;
}

export { createToastManager, useToastManager } from "./toast-manager.js";
