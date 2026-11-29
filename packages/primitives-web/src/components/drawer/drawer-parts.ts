// Drawer's namespace: a Dialog with swipe gestures, snap points and indent effects. Its Trigger,
// Portal, Title, Description and Close are Dialog's parts under its own names.
import { createDrawerHandle, DrawerHandle } from "@sohedra/primitives-core/drawer";

import DrawerBackdrop from "./drawer-backdrop.svelte";
import DrawerClose from "./drawer-close.svelte";
import DrawerContent from "./drawer-content.svelte";
import DrawerDescription from "./drawer-description.svelte";
import DrawerIndentBackground from "./drawer-indent-background.svelte";
import DrawerIndent from "./drawer-indent.svelte";
import DrawerPopup from "./drawer-popup.svelte";
import DrawerPortal from "./drawer-portal.svelte";
import DrawerProvider from "./drawer-provider.svelte";
import DrawerRoot from "./drawer-root.svelte";
import DrawerSwipeArea from "./drawer-swipe-area.svelte";
import DrawerTitle from "./drawer-title.svelte";
import DrawerTrigger from "./drawer-trigger.svelte";
import type {
	DrawerBackdropProps,
	DrawerBackdropState,
	DrawerCloseProps,
	DrawerCloseState,
	DrawerContentProps,
	DrawerContentState,
	DrawerDescriptionProps,
	DrawerDescriptionState,
	DrawerIndentBackgroundProps,
	DrawerIndentBackgroundState,
	DrawerIndentProps,
	DrawerIndentState,
	DrawerPopupProps,
	DrawerPopupState,
	DrawerPortalProps,
	DrawerPortalState,
	DrawerProviderProps,
	DrawerProviderState,
	DrawerRootActions,
	DrawerRootChangeEventDetails,
	DrawerRootChangeEventReason,
	DrawerRootComponent,
	DrawerRootProps,
	DrawerRootSnapPointChangeEventDetails,
	DrawerRootSnapPointChangeEventReason,
	DrawerRootState,
	DrawerSnapPoint,
	DrawerSwipeAreaProps,
	DrawerSwipeAreaState,
	DrawerTitleProps,
	DrawerTitleState,
	DrawerTriggerComponent,
	DrawerTriggerProps,
	DrawerTriggerState,
	DrawerViewportProps,
	DrawerViewportState,
	DrawerVirtualKeyboardProviderProps,
	DrawerVirtualKeyboardProviderState,
} from "./drawer-types.js";
import DrawerViewport from "./drawer-viewport.svelte";
import DrawerVirtualKeyboardProvider from "./drawer-virtual-keyboard-provider.svelte";

/** Groups all parts of the drawer. Doesn't render its own HTML element. */
export const Root: DrawerRootComponent = DrawerRoot;
export declare namespace Root {
	export type State = DrawerRootState;
	export type Props<Payload = unknown> = DrawerRootProps<Payload>;
	export type Actions = DrawerRootActions;
	export type ChangeEventReason = DrawerRootChangeEventReason;
	export type ChangeEventDetails = DrawerRootChangeEventDetails;
	export type SnapPointChangeEventReason = DrawerRootSnapPointChangeEventReason;
	export type SnapPointChangeEventDetails = DrawerRootSnapPointChangeEventDetails;
	export type SnapPoint = DrawerSnapPoint;
}

/**
 * Provides a shared context for coordinating global Drawer UI, such as indent/background effects
 * based on whether any Drawer is open. Doesn't render its own HTML element.
 */
export const Provider = DrawerProvider;
export declare namespace Provider {
	export type State = DrawerProviderState;
	export type Props = DrawerProviderProps;
}

/**
 * A wrapper for the app content that is indented while a drawer within the provider is open, and
 * follows the frontmost drawer's swipe. Renders a `<div>` element.
 */
export const Indent = DrawerIndent;
export declare namespace Indent {
	export type State = DrawerIndentState;
	export type Props = DrawerIndentProps;
}

/**
 * An element placed before Drawer.Indent to render a background layer that can be styled based on
 * whether any drawer is open. Renders a `<div>` element.
 */
export const IndentBackground = DrawerIndentBackground;
export declare namespace IndentBackground {
	export type State = DrawerIndentBackgroundState;
	export type Props = DrawerIndentBackgroundProps;
}

/** A button that opens the drawer. Renders a `<button>` element. */
export const Trigger: DrawerTriggerComponent = DrawerTrigger;
export declare namespace Trigger {
	export type State = DrawerTriggerState;
	export type Props<Payload = unknown> = DrawerTriggerProps<Payload>;
}

/**
 * A portal element that moves the popup to a different part of the DOM. By default, the portal
 * element is appended to `<body>`. Renders a `<div>` element.
 */
export const Portal = DrawerPortal;
export declare namespace Portal {
	export type State = DrawerPortalState;
	export type Props = DrawerPortalProps;
}

/** A container for the drawer contents. Renders a `<div>` element. */
export const Popup = DrawerPopup;
export declare namespace Popup {
	export type State = DrawerPopupState;
	export type Props = DrawerPopupProps;
}

/**
 * An invisible area that listens for swipe gestures to open the drawer. Renders a `<div>` element.
 */
export const SwipeArea = DrawerSwipeArea;
export declare namespace SwipeArea {
	export type State = DrawerSwipeAreaState;
	export type Props = DrawerSwipeAreaProps;
}

/**
 * A container for the drawer contents: a mouse press inside it selects text instead of starting a
 * swipe. Renders a `<div>` element.
 */
export const Content = DrawerContent;
export declare namespace Content {
	export type State = DrawerContentState;
	export type Props = DrawerContentProps;
}

/** An overlay displayed beneath the popup. Renders a `<div>` element. */
export const Backdrop = DrawerBackdrop;
export declare namespace Backdrop {
	export type State = DrawerBackdropState;
	export type Props = DrawerBackdropProps;
}

/**
 * A positioning container for the drawer popup that can be made scrollable. Renders a `<div>`
 * element.
 */
export const Viewport = DrawerViewport;
export declare namespace Viewport {
	export type State = DrawerViewportState;
	export type Props = DrawerViewportProps;
}

/** A heading that labels the drawer. Renders an `<h2>` element. */
export const Title = DrawerTitle;
export declare namespace Title {
	export type State = DrawerTitleState;
	export type Props = DrawerTitleProps;
}

/** A paragraph with additional information about the drawer. Renders a `<p>` element. */
export const Description = DrawerDescription;
export declare namespace Description {
	export type State = DrawerDescriptionState;
	export type Props = DrawerDescriptionProps;
}

/** A button that closes the drawer. Renders a `<button>` element. */
export const Close = DrawerClose;
export declare namespace Close {
	export type State = DrawerCloseState;
	export type Props = DrawerCloseProps;
}

/**
 * Provides keyboard-aware focus and scroll handling for bottom-sheet drawers with form fields.
 * Place it inside Drawer.Root, around the Drawer.Viewport. Doesn't render its own HTML element.
 */
export const VirtualKeyboardProvider = DrawerVirtualKeyboardProvider;
export declare namespace VirtualKeyboardProvider {
	export type State = DrawerVirtualKeyboardProviderState;
	export type Props = DrawerVirtualKeyboardProviderProps;
}

export { createDrawerHandle as createHandle, DrawerHandle as Handle };
