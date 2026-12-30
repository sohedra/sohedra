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
import type { LynxElements, LynxLayoutChangeEvent } from "@sohedra/svelte-lynx";
import type { Component, ComponentConstructorOptions, Snippet, SvelteComponent } from "svelte";

import type { LynxTypes, Props, SohedraComponentProps } from "../../foundation/kernel/index.js";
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

export type DrawerRootChangeEventDetails = PlatformDrawerRootChangeEventDetails<LynxTypes>;
export type DrawerRootSnapPointChangeEventDetails =
	PlatformDrawerRootSnapPointChangeEventDetails<LynxTypes>;
export type DrawerRootActions = DialogRootActions;

export interface DrawerRootProps<Payload = unknown> extends Omit<
	DialogRootProps<Payload>,
	"onOpenChange" | "handle" | "modal"
> {
	/**
	 * Determines if the drawer enters a modal state when open.
	 * - `true`: a screen reader stays in the drawer, and what is below it takes no tap.
	 * - `false`: the rest of the app can still be used.
	 * - `'trap-focus'`: a screen reader stays in the drawer, and what is below it still takes taps.
	 *
	 * When `modal` is `true` or `'trap-focus'`, render `<Drawer.Close>` inside `<Drawer.Popup>`
	 * so a screen reader has a way out.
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
	 * The swipe direction used to dismiss the drawer.
	 * @default 'down'
	 */
	swipeDirection?: DrawerSwipeDirection | undefined;
	/**
	 * Snap points used to position the drawer.
	 * Use numbers between 0 and 1 to represent fractions of the viewport height, numbers greater than 1
	 * as pixel values, or strings in `px`/`rem` units (for example, `'148px'` or `'30rem'`, at 16 pixels a
	 * `rem`). Move the Popup by `--drawer-snap-point-offset`.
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
	LynxElements["view"],
	DrawerPopupState
> {
	/**
	 * Determines the element to focus when the drawer is opened.
	 * On a phone that is the screen reader's focus, and it moves to the first text in the popup. A text
	 * field takes focus only when named here, as its keyboard opens then. On a desktop it moves to the popup.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus to the first text, or to the first control on a desktop.
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	initialFocus?: DialogPopupProps["initialFocus"];
	/**
	 * Determines the element to focus when the drawer is closed.
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`touch`, or `mouse` or `keyboard` on a desktop).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to
	 *   do nothing.
	 */
	finalFocus?: DialogPopupProps["finalFocus"];
}

export interface DrawerBackdropProps extends SohedraComponentProps<
	LynxElements["view"],
	DrawerBackdropState
> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
}

export interface DrawerViewportProps extends SohedraComponentProps<
	LynxElements["view"],
	DrawerViewportState
> {}

export interface DrawerContentProps extends SohedraComponentProps<
	LynxElements["view"],
	DrawerContentState
> {}

export interface DrawerIndentProps extends SohedraComponentProps<
	LynxElements["view"],
	DrawerIndentState
> {}

export interface DrawerIndentBackgroundProps extends SohedraComponentProps<
	LynxElements["view"],
	DrawerIndentBackgroundState
> {}

export interface DrawerProviderProps {
	/** The content the provider coordinates: the app, its drawers and their indents. */
	children?: Snippet | undefined;
}

/** What `useDrawerPopupLayout` returns. */
export interface DrawerPopupLayout {
	/** Whether the popup waits for a size its snap points need: it keeps its starting style until then. */
	readonly isWaiting: boolean;
	/** The popup's CSS variables. */
	readonly style: string;
	/** Hears the popup's height. */
	onlayoutchange(event: LynxLayoutChangeEvent): void;
}

/** What `useDrawerSwipe` returns, for the parts of the drawer. */
export interface DrawerSwipe {
	/** For Drawer.Viewport: what a finger or the mouse does on the popup in it. */
	readonly props: Props;
	/** Whether the last swipe closes the drawer. */
	readonly isDismissal: boolean;
	/** Drawer.Popup's CSS variables of the swipe, and no transition while it lasts. */
	readonly popupStyle: string;
	/** Drawer.Backdrop's. */
	readonly backdropStyle: string;
}
