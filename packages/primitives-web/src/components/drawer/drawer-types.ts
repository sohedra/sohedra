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
	DrawerTouchMoveTrack,
} from "@sohedra/primitives-core/drawer";
import type {
	SwipeProgressDetails,
	SwipeReleaseVelocity,
	SwipeDirection,
} from "@sohedra/primitives-core/foundation/gesture";
import type { Point } from "@sohedra/primitives-core/foundation/kernel";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type { ScrollAxis } from "../../foundation/gesture/index.js";
import type {
	WebTypes,
	ConstructorOptions,
	SohedraComponentProps,
	Props,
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

export interface CloseWatcherLike {
	addEventListener(type: "cancel", listener: (event: Event) => void): void;
	removeEventListener(type: "cancel", listener: (event: Event) => void): void;
	destroy(): void;
}

/** The touch handlers Drawer.Viewport forwards its touches to. */
export interface DrawerVirtualKeyboard {
	onTouchStart(event: TouchEvent): void;
	/** Fed from the Viewport's capture listener, so it runs even when the swipe claims the move. */
	onTouchMove(event: TouchEvent): void;
	onTouchEnd(event: TouchEvent): void;
	onTouchCancel(): void;
}

/** The band of the layout viewport the keyboard leaves visible. */
export interface KeyboardVisualViewport {
	readonly top: number;
	readonly bottom: number;
	/** Whether the browser is still resizing the layout viewport to the visual viewport. */
	readonly resizing: boolean;
}

/** A tap that opens the keyboard: the field to focus, and the element the tap clicks. */
export interface KeyboardTouchTarget {
	readonly focusTarget: HTMLElement;
	readonly clickTarget: HTMLElement;
}

/** What the alignment and the tap path share. */
export interface KeyboardSession {
	/** The keyboard field that has focus inside the drawer. */
	focusedTarget: HTMLElement | null;
	/** Whether the tap path is moving focus itself (its blur is not a real focus change). */
	programmaticFocus: boolean;
	/** The keyboard's visible band, while the alignment is connected. */
	getKeyboardViewport: (() => KeyboardVisualViewport | null) | null;
}

export interface KeyboardAlignmentOptions {
	/** The drawer's `modal`: a modal drawer keeps the page from scrolling under the keyboard. */
	readonly modal: boolean | "trap-focus";
	/** Whether a drawer nested in this one is open, which aligns its own field instead. */
	readonly nestedDrawerOpen: boolean;
}

/** What `useDrawerPopupLayout` returns. */
export interface DrawerPopupLayout {
	/** For the popup element: the attachment that writes a nested drawer's swipe progress. */
	readonly props: Props;
	/** The popup's CSS variables. */
	readonly style: string;
}

/** A touch move the Viewport claimed in a capture listener, fed to the swipe directly. */
export interface NativeTouchMove {
	readonly touches: TouchList;
	readonly currentTarget: HTMLElement;
	readonly nativeEvent: TouchEvent;
	readonly defaultPrevented: boolean;
	readonly timeStamp: number;
}

export type SwipeStartEvent = PointerEvent | TouchEvent;

export type SwipeMoveEvent = PointerEvent | TouchEvent | NativeTouchMove;

/** A swipe's progress details: the drag and the direction it set out in. */
export type DrawerSwipeProgressDetails = SwipeProgressDetails;

/** A released swipe. */
export interface DrawerSwipeRelease extends SwipeReleaseVelocity {
	readonly event: PointerEvent | TouchEvent;
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
}

/** What a drawer's swipe reads, as `useDrawerSwipe`'s options. */
export interface DrawerSwipeOptions {
	/** Whether a press may start a swipe now. */
	readonly enabled: boolean;
	/** The directions the swipe moves in; the first one dismisses. */
	readonly directions: readonly SwipeDirection[];
	/** The element the swipe moves and measures. */
	readonly element: HTMLElement | null;
	/** The CSS variables the drag's movement is written to, per axis. */
	readonly movementCssVars: { readonly x: string; readonly y: string };
	/** The dismiss line (px), or a function of the element and direction. @default 40 */
	readonly swipeThreshold?:
		| number
		| ((element: HTMLElement, direction: SwipeDirection) => number)
		| undefined;
	/** Whether a swipe may start at `position` (asked on the press and on later moves). */
	readonly canStart?:
		| ((position: Point, nativeEvent: PointerEvent | TouchEvent) => boolean)
		| undefined;
	/** Whether a press inside a scroll container doesn't start a swipe. @default false */
	readonly ignoreScrollableAncestors?: boolean | undefined;
	/** Whether touches ignore interactive elements too. @default true */
	readonly ignoreSelectorWhenTouch?: boolean | undefined;
	/** Whether the element follows the drag. @default true */
	readonly trackDrag?: boolean | undefined;
	/**
	 * Whether a touch over a gesture along the other axis (a cross-axis scroller) waits for the
	 * swipe's axis to win it. Off for a part that decides its touch moves itself and feeds them
	 * through `moveNative`. @default true
	 */
	readonly arbitrateTouches?: boolean | undefined;
	/** Called when a press starts a swipe. */
	readonly onSwipeStart?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	/** Called on every move with how far the swipe has gone towards dismissing, from 0 to 1. */
	readonly onProgress?:
		| ((progress: number, details: DrawerSwipeProgressDetails | undefined) => void)
		| undefined;
	/** Called when a press ends without a swipe. */
	readonly onCancel?: ((event: PointerEvent | TouchEvent) => void) | undefined;
	/** Called when a swipe starts or ends running. */
	readonly onSwipingChange?: ((swiping: boolean) => void) | undefined;
	/** Decides a release: `true` dismisses, `false` snaps back, nothing leaves it to the threshold. */
	readonly onRelease?: ((release: DrawerSwipeRelease) => boolean | void) | undefined;
	/** Called when a release dismisses, with the direction it dismissed in. */
	readonly onDismiss?:
		| ((event: PointerEvent | TouchEvent, direction: SwipeDirection) => void)
		| undefined;
}

/** How the swipe reads a start. */
export interface SwipeStartRules {
	readonly axis: ScrollAxis;
	/** A touch inside scrolling content may start (it waited for the scroll edge). */
	readonly ignoreScrollable: boolean;
	readonly ignoreSelectorWhenTouch: boolean;
	readonly ignoreScrollableAncestors: boolean;
}

/** Whether a start is allowed, and whether it starts from scrolling content. */
export interface SwipeStartCheck {
	readonly allowed: boolean;
	readonly fromScrollable: boolean;
}

/** A touch on the Viewport, from its start. */
export interface DrawerTouchTrack extends DrawerTouchMoveTrack {
	/** Whether it started inside the popup (a swipe may start after it leaves). */
	readonly startedInPopup: boolean;
	/** The scroll container the touch would scroll along the drawer's axis. */
	readonly scrollTarget: HTMLElement | null;
}

/** What the document's touch-move listener reads and writes of the Viewport's touch. */
export interface ViewportTouchMoveView {
	readonly nestedDrawerOpen: boolean;
	readonly axis: ScrollAxis;
	readonly direction: SwipeDirection;
	/** The current touch (written back after each move). */
	touch: DrawerTouchTrack | null;
	/** Whether the current touch never swipes. */
	readonly ignored: boolean;
	readonly virtualKeyboard: DrawerVirtualKeyboard | null;
	readonly moveNative: (event: TouchEvent, currentTarget: HTMLElement) => void;
}
