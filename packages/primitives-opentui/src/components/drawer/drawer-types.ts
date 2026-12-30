import type {
	DrawerHandle,
	DrawerBackdropState,
	DrawerContentState,
	DrawerIndentBackgroundState,
	DrawerIndentState,
	DrawerPopupState,
	DrawerProviderState,
	DrawerRootChangeEventDetails as PlatformDrawerRootChangeEventDetails,
	DrawerRootChangeEventReason,
	DrawerRootSnapPointChangeEventDetails as PlatformDrawerRootSnapPointChangeEventDetails,
	DrawerRootSnapPointChangeEventReason,
	DrawerRootState,
	DrawerSnapPoint,
	DrawerSwipeDirection,
	DrawerViewportState,
} from "@sohedra/primitives-core/drawer";
import type { Point } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { OpenTUITypes, Props, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type {
	DialogCloseProps,
	DialogCloseState as DrawerCloseState,
	DialogDescriptionProps,
	DialogDescriptionState as DrawerDescriptionState,
	DialogPopupProps,
	DialogPortalProps,
	DialogPortalState as DrawerPortalState,
	DialogRootActions,
	DialogRootProps,
	DialogTitleProps,
	DialogTitleState as DrawerTitleState,
	DialogTriggerProps,
	DialogTriggerState as DrawerTriggerState,
} from "../dialog/index.js";

// The states of the parts borrowed from Dialog, under Drawer's names.
export type {
	DrawerTriggerState,
	DrawerPortalState,
	DrawerTitleState,
	DrawerDescriptionState,
	DrawerCloseState,
};

export type {
	DrawerBackdropState,
	DrawerContentState,
	DrawerHandle,
	DrawerIndentBackgroundState,
	DrawerIndentState,
	DrawerPopupState,
	DrawerProviderState,
	DrawerRootChangeEventReason,
	DrawerRootSnapPointChangeEventReason,
	DrawerRootState,
	DrawerSnapPoint,
	DrawerSwipeDirection,
	DrawerViewportState,
};

export type DrawerRootChangeEventDetails = PlatformDrawerRootChangeEventDetails<OpenTUITypes>;
export type DrawerRootSnapPointChangeEventDetails =
	PlatformDrawerRootSnapPointChangeEventDetails<OpenTUITypes>;
export type DrawerRootActions = DialogRootActions;

export interface DrawerRootProps<Payload = unknown> extends Omit<
	DialogRootProps<Payload>,
	"onOpenChange" | "handle" | "modal"
> {
	/**
	 * Determines if the drawer enters a modal state when open.
	 * - `true`: Tab stays in the drawer, and what is below it takes no press.
	 * - `false`: the rest of the app can still be used.
	 * - `'trap-focus'`: Tab stays in the drawer, and what is below it still takes presses.
	 *
	 * When `modal` is `true` or `'trap-focus'`, render `<Drawer.Close>` inside `<Drawer.Popup>`: it is
	 * the way out that shows.
	 * @default true
	 */
	modal?: boolean | "trap-focus" | undefined;
	/** Event handler called when the drawer is opened or closed. */
	onOpenChange?: ((open: boolean, eventDetails: DrawerRootChangeEventDetails) => void) | undefined;
	/**
	 * A handle to associate the drawer with a trigger.
	 * If specified, allows detached triggers to control the drawer's open state.
	 * Can be created with the Drawer.createHandle() method.
	 */
	handle?: DrawerHandle<Payload> | undefined;
	/**
	 * The way the drawer leaves, and the mouse drags it to: `down` for one at the bottom edge. It can be
	 * dragged while it lies in a Drawer.Viewport, by what is no control and not in Drawer.Content.
	 * @default 'down'
	 */
	swipeDirection?: DrawerSwipeDirection | undefined;
	/**
	 * Snap points used to position the drawer.
	 * Use numbers between 0 and 1 to represent fractions of the viewport height, numbers greater than 1
	 * as rows. The Popup moves itself. Two within a row of each other count as one.
	 */
	snapPoints?: DrawerSnapPoint[] | undefined;
	/**
	 * Disables velocity-based snap skipping so drag distance determines the next snap point.
	 * @default false
	 */
	snapToSequentialPoints?: boolean | undefined;
	/**
	 * The currently active snap point (`bind:snapPoint`). Use with `onSnapPointChange` to control
	 * the snap point.
	 */
	snapPoint?: DrawerSnapPoint | null | undefined;
	/** The initial snap point value when uncontrolled. */
	defaultSnapPoint?: DrawerSnapPoint | null | undefined;
	/** Callback fired when the snap point changes. */
	onSnapPointChange?:
		| ((
				snapPoint: DrawerSnapPoint | null,
				eventDetails: DrawerRootSnapPointChangeEventDetails,
		  ) => void)
		| undefined;
}

/** Drawer.Root as a component type, generic over the payload. */
export interface DrawerRootComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<DrawerRootProps<Payload>>,
	): SvelteComponent<DrawerRootProps<Payload>> & {
		$$bindings?: "open" | "snapPoint";
	} & DrawerRootActions;
	<Payload = unknown>(
		internals: unknown,
		props: DrawerRootProps<Payload>,
	): ReturnType<Component<DrawerRootProps<Payload>, DrawerRootActions>>;
	z_$$bindings?: "open" | "snapPoint";
}

export interface DrawerTriggerProps<Payload = unknown> extends Omit<
	DialogTriggerProps<Payload>,
	"handle"
> {
	/**
	 * A handle to associate the trigger with a drawer.
	 * Can be created with the Drawer.createHandle() method.
	 */
	handle?: DrawerHandle<Payload> | undefined;
}

/** Drawer.Trigger as a component type, generic over the payload. */
export interface DrawerTriggerComponent {
	new <Payload = unknown>(
		options: ComponentConstructorOptions<DrawerTriggerProps<Payload>>,
	): SvelteComponent<DrawerTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		internals: unknown,
		props: DrawerTriggerProps<Payload>,
	): ReturnType<Component<DrawerTriggerProps<Payload>>>;
	z_$$bindings?: "ref";
}

export type DrawerPortalProps = DialogPortalProps;
export type DrawerTitleProps = DialogTitleProps;
export type DrawerDescriptionProps = DialogDescriptionProps;
export type DrawerCloseProps = DialogCloseProps;

export interface DrawerPopupProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerPopupState
> {
	/**
	 * Determines the element to focus when the drawer is opened.
	 * By default, the popup itself is focused.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	initialFocus?: DialogPopupProps["initialFocus"];
	/**
	 * Determines the element to focus when the drawer is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse` or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: DialogPopupProps["finalFocus"];
}

export interface DrawerBackdropProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerBackdropState
> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
}

export interface DrawerViewportProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerViewportState
> {}

/** The props of Drawer.Content: a mouse press in it selects text instead of dragging the drawer. */
export interface DrawerContentProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerContentState
> {}

export interface DrawerIndentProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerIndentState
> {}

export interface DrawerIndentBackgroundProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	DrawerIndentBackgroundState
> {}

export interface DrawerProviderProps {
	/** The content the provider coordinates: the app, its drawers and their indents. */
	children?: Snippet | undefined;
}

/** What `useDrawerSwipe` returns. */
export interface DrawerSwipe {
	/** For the Popup's box, which hears the mouse. */
	readonly props: Pick<OpenTUIElements["box"], "onMouseDown" | "onMouseDrag" | "onMouseUp">;
	/** How far the mouse holds the popup from its place, in cells. */
	readonly movement: Point;
}

/** What `useDrawerPopupLayout` returns. */
export interface DrawerPopupLayout {
	/** For `Part`'s `after`: where its snap point puts the popup. */
	readonly after: Props;
}
