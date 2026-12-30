// Drawer's namespace: a Dialog with snap points and indent effects. Its Trigger, Portal,
// Backdrop, Title, Description and Close are Dialog's parts under its own names.
import { createDrawerHandle, DrawerHandle } from "@sohedra/primitives-core/drawer";

import * as DialogParts from "../dialog/dialog-parts.js";
import DrawerContent from "./drawer-content.svelte";
import DrawerIndentBackground from "./drawer-indent-background.svelte";
import DrawerIndent from "./drawer-indent.svelte";
import DrawerPopup from "./drawer-popup.svelte";
import DrawerProvider from "./drawer-provider.svelte";
import DrawerRoot from "./drawer-root.svelte";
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
	DrawerTitleProps,
	DrawerTitleState,
	DrawerTriggerComponent,
	DrawerTriggerProps,
	DrawerTriggerState,
	DrawerViewportProps,
	DrawerViewportState,
} from "./drawer-types.js";
import DrawerViewport from "./drawer-viewport.svelte";

/** Groups all parts of the drawer. Doesn't render its own element. */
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
 * based on whether any Drawer is open. Doesn't render its own element.
 */
export const Provider = DrawerProvider;
export declare namespace Provider {
	export type State = DrawerProviderState;
	export type Props = DrawerProviderProps;
}

/**
 * A wrapper for the app content that is indented while a drawer within the provider is open. Renders a `<box>` element.
 */
export const Indent = DrawerIndent;
export declare namespace Indent {
	export type State = DrawerIndentState;
	export type Props = DrawerIndentProps;
}

/**
 * An element placed before Drawer.Indent to render a background layer that can be styled based on
 * whether any drawer is open. Renders a `<box>` element.
 */
export const IndentBackground = DrawerIndentBackground;
export declare namespace IndentBackground {
	export type State = DrawerIndentBackgroundState;
	export type Props = DrawerIndentBackgroundProps;
}

/** A button that opens the drawer. Renders a `<box>` element. */
// Boundary: Svelte's component types are invariant in their props; this one takes Drawer's handle.
export const Trigger = DialogParts.Trigger as DrawerTriggerComponent;
export declare namespace Trigger {
	export type State = DrawerTriggerState;
	export type Props<Payload = unknown> = DrawerTriggerProps<Payload>;
}

/**
 * A portal element that moves the popup to a layer above the app. Renders a `<box>` element.
 */
export const Portal = DialogParts.Portal;
export declare namespace Portal {
	export type State = DrawerPortalState;
	export type Props = DrawerPortalProps;
}

/** A container for the drawer contents. Renders a `<box>` element. */
export const Popup = DrawerPopup;
export declare namespace Popup {
	export type State = DrawerPopupState;
	export type Props = DrawerPopupProps;
}

/**
 * A container for the drawer contents: a mouse press inside it selects text instead of dragging the drawer.
 * Renders a `<box>` element.
 */
export const Content = DrawerContent;
export declare namespace Content {
	export type State = DrawerContentState;
	export type Props = DrawerContentProps;
}

/** An overlay displayed beneath the popup. Renders a `<box>` element. */
export const Backdrop = DialogParts.Backdrop;
export declare namespace Backdrop {
	export type State = DrawerBackdropState;
	export type Props = DrawerBackdropProps;
}

/**
 * A positioning container for the drawer popup. Renders a `<box>`
 * element.
 */
export const Viewport = DrawerViewport;
export declare namespace Viewport {
	export type State = DrawerViewportState;
	export type Props = DrawerViewportProps;
}

/** A heading that labels the drawer. Renders a `<box>` element. */
export const Title = DialogParts.Title;
export declare namespace Title {
	export type State = DrawerTitleState;
	export type Props = DrawerTitleProps;
}

/** A paragraph with additional information about the drawer. Renders a `<box>` element. */
export const Description = DialogParts.Description;
export declare namespace Description {
	export type State = DrawerDescriptionState;
	export type Props = DrawerDescriptionProps;
}

/** A button that closes the drawer. Renders a `<box>` element. */
export const Close = DialogParts.Close;
export declare namespace Close {
	export type State = DrawerCloseState;
	export type Props = DrawerCloseProps;
}

export { createDrawerHandle as createHandle, DrawerHandle as Handle };
