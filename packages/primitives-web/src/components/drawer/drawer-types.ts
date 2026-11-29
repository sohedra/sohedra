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
	DrawerSwipeAreaState,
	DrawerSwipeDirection,
	DrawerViewportState,
	DrawerVirtualKeyboardProviderState,
} from "@sohedra/primitives-core/drawer";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type {
	WebTypes,
	ConstructorOptions,
	SohedraComponentProps,
} from "../../foundation/kernel/index.js";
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
	DrawerSwipeAreaState,
	DrawerSwipeDirection,
	DrawerViewportState,
	DrawerVirtualKeyboardProviderState,
};

export type DrawerRootChangeEventDetails = PlatformDrawerRootChangeEventDetails<WebTypes>;
export type DrawerRootSnapPointChangeEventDetails =
	PlatformDrawerRootSnapPointChangeEventDetails<WebTypes>;
export type DrawerRootActions = DialogRootActions;

export interface DrawerRootProps<Payload = unknown> extends Omit<
	DialogRootProps<Payload>,
	"onOpenChange" | "handle" | "modal"
> {
	/**
	 * Determines if the drawer enters a modal state when open.
	 * - `true`: user interaction is limited to just the drawer: focus is trapped, document page scroll is locked, and pointer interactions on outside elements are disabled.
	 * - `false`: user interaction with the rest of the document is allowed.
	 * - `'trap-focus'`: focus is trapped inside the drawer, but document page scroll is not locked and pointer interactions outside of it remain enabled.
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
	 * Use numbers between 0 and 1 to represent fractions of the viewport height,
	 * numbers greater than 1 as pixel values, or strings in `px`/`rem` units
	 * (for example, `'148px'` or `'30rem'`).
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
		options: ConstructorOptions<DrawerRootProps<Payload>>,
	): SvelteComponent<DrawerRootProps<Payload>> & {
		$$bindings?: "open" | "snapPoint";
	} & DrawerRootActions;
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: DrawerRootProps<Payload>,
	): ReturnType<Component<DrawerRootProps<Payload>, DrawerRootActions>>;
	element?: typeof HTMLElement;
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
		options: ConstructorOptions<DrawerTriggerProps<Payload>>,
	): SvelteComponent<DrawerTriggerProps<Payload>> & { $$bindings?: "ref" };
	<Payload = unknown>(
		this: void,
		internals: ComponentInternals,
		props: DrawerTriggerProps<Payload>,
	): ReturnType<Component<DrawerTriggerProps<Payload>>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "ref";
}

export type DrawerPortalProps = DialogPortalProps;
export type DrawerTitleProps = DialogTitleProps;
export type DrawerDescriptionProps = DialogDescriptionProps;
export type DrawerCloseProps = DialogCloseProps;

export interface DrawerPopupProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerPopupState,
	HTMLDivElement
> {
	/**
	 * Determines the element to focus when the drawer is opened.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (first tabbable element or popup).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 *
	 * By default, the popup itself is focused.
	 */
	initialFocus?: DialogPopupProps["initialFocus"];
	/**
	 * Determines the element to focus when the drawer is closed.
	 *
	 * - `false`: Do not move focus.
	 * - `true`: Move focus based on the default behavior (trigger or previously focused element).
	 * - an element: Move focus to it.
	 * - `function`: Called with the interaction type (`mouse`, `touch`, `pen`, or `keyboard`).
	 *   Return an element to focus, `true` to use the default behavior, or `false`/`undefined` to do nothing.
	 */
	finalFocus?: DialogPopupProps["finalFocus"];
}

export interface DrawerBackdropProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerBackdropState,
	HTMLDivElement
> {
	/**
	 * Whether the backdrop is forced to render even when nested.
	 * @default false
	 */
	forceRender?: boolean | undefined;
}

export interface DrawerViewportProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerViewportState,
	HTMLDivElement
> {}

export interface DrawerContentProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerContentState,
	HTMLDivElement
> {}

export interface DrawerSwipeAreaProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerSwipeAreaState,
	HTMLDivElement
> {
	/**
	 * Whether the swipe area is disabled.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The swipe direction that opens the drawer.
	 * Defaults to the opposite of `Drawer.Root` `swipeDirection`.
	 */
	swipeDirection?: DrawerSwipeDirection | undefined;
}

export interface DrawerIndentProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerIndentState,
	HTMLDivElement
> {}

export interface DrawerIndentBackgroundProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	DrawerIndentBackgroundState,
	HTMLDivElement
> {}

export interface DrawerProviderProps {
	/** The content the provider coordinates: the app, its drawers and their indents. */
	children?: Snippet | undefined;
}

export interface DrawerVirtualKeyboardProviderProps {
	/** The drawer content whose fields stay above the software keyboard. */
	children?: Snippet | undefined;
}
