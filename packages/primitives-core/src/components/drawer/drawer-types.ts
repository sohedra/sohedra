import type { SwipeDirection, SwipeAxis, ScrollMetrics } from "../../foundation/gesture/index.js";
import type {
	ChangeEventDetails,
	REASONS,
	PlatformTypes,
	Point,
	Bound,
} from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { DialogStore } from "../dialog/index.js";
import type { DrawerProviderStore } from "./drawer-provider-store.svelte.js";
import type { DrawerStack } from "./drawer-stack.svelte.js";
import type { DrawerStore } from "./drawer-store.svelte.js";

/** The direction a drawer is swiped in to dismiss it. */
export type DrawerSwipeDirection = SwipeDirection;

/**
 * A position the drawer can rest at: a number between 0 and 1 is a fraction of the viewport
 * height, a number above 1 a height in pixels, and a string a length in `px` or `rem`.
 */
export type DrawerSnapPoint = number | string;

export interface DrawerRootState {}

export type DrawerRootChangeEventReason =
	| typeof REASONS.triggerPress
	| typeof REASONS.outsidePress
	| typeof REASONS.escapeKey
	| typeof REASONS.closeWatcher
	| typeof REASONS.closePress
	| typeof REASONS.focusOut
	| typeof REASONS.imperativeAction
	| typeof REASONS.swipe
	| typeof REASONS.none;

export type DrawerRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	DrawerRootChangeEventReason | T["reasons"],
	{
		/** Prevents the popup from unmounting until the `unmount` action is called. */
		preventUnmountOnClose: () => void;
	},
	T
>;

export type DrawerRootSnapPointChangeEventReason = DrawerRootChangeEventReason;

export type DrawerRootSnapPointChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	DrawerRootSnapPointChangeEventReason | T["reasons"],
	{},
	T
>;

export interface DrawerPopupState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the active snap point is the full-height expanded state. */
	expanded: boolean;
	/** Whether the drawer is nested within a parent drawer. */
	nested: boolean;
	/** Whether the drawer has nested drawers open. */
	nestedDrawerOpen: boolean;
	/** Whether a nested drawer is currently being swiped. */
	nestedDrawerSwiping: boolean;
	/** The swipe direction used to dismiss the drawer. */
	swipeDirection: DrawerSwipeDirection;
	/** Whether the drawer is being swiped. */
	swiping: boolean;
}

export interface DrawerBackdropState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

export interface DrawerViewportState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
	/** Whether the drawer is nested within another drawer. */
	nested: boolean;
	/** Whether the drawer has nested drawers open. */
	nestedDialogOpen: boolean;
}

export interface DrawerSwipeAreaState {
	/** Whether the drawer is currently open. */
	open: boolean;
	/** Whether the swipe area is currently being swiped. */
	swiping: boolean;
	/** The swipe direction that opens the drawer. */
	swipeDirection: DrawerSwipeDirection;
	/** Whether the swipe area is disabled. */
	disabled: boolean;
}

export interface DrawerIndentState {
	/** Whether any drawer within the provider is open. */
	active: boolean;
}

export interface DrawerIndentBackgroundState {
	/** Whether any drawer within the provider is open. */
	active: boolean;
}

export interface DrawerContentState {}
export interface DrawerProviderState {}
export interface DrawerVirtualKeyboardProviderState {}

/** What the frontmost drawer's swipe shows outside it (Drawer.Indent's variables). */
export interface DrawerSwipeVisual {
	/** How far the drawer being swiped has moved towards closed, from 0 to 1. */
	readonly swipeProgress: number;
	/** The frontmost open drawer's height while it is swiped (0 otherwise). */
	readonly frontmostHeight: number;
}

/** A snap point placed in the viewport: its height and how far the popup moves down to show it. */
export interface ResolvedDrawerSnapPoint {
	readonly value: DrawerSnapPoint;
	readonly height: number;
	readonly offset: number;
}

/** What snap points are resolved against: the measured viewport, popup and root font size. */
export interface SnapPointMeasurements {
	readonly viewportHeight: number;
	readonly popupHeight: number;
	readonly rootFontSize: number;
}

/** The distance between the two lowest snap point offsets, for the backdrop's progress. */
export interface SnapPointRange {
	readonly minOffset: number;
	readonly range: number;
}

/** A released swipe, as the gesture measured it. */
export interface DrawerReleaseGesture {
	/** The direction the swipe set out in (none when it moved along no allowed direction). */
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
	/** The gesture's average velocity (px/ms). */
	readonly velocityX: number;
	readonly velocityY: number;
	/** The velocity at the release (px/ms). */
	readonly releaseVelocityX: number;
	readonly releaseVelocityY: number;
}

/** The drawer a swipe was released on. */
export interface DrawerReleaseInput extends DrawerReleaseGesture {
	readonly swipeDirection: SwipeDirection;
	/** The popup's size along the swipe direction (px). */
	readonly popupSize: number;
	/** Whether the drawer has snap points (`snapPoints` given and not empty). */
	readonly hasSnapPoints: boolean;
	readonly popupHeight: number;
	readonly snapPoints: readonly ResolvedDrawerSnapPoint[];
	readonly activeSnapPointOffset: number | null;
	readonly snapToSequentialPoints: boolean;
}

/**
 * What a release does:
 * - `default`: the gesture decides (a changed mind snaps back, a swipe past the threshold
 *   dismisses);
 * - `settle`: snap back, staying open;
 * - `close`: dismiss in `direction`;
 * - `snap`: settle on `point`;
 * - `close-from-snap`: dismiss from the snap points (settling in place when the change to no snap
 *   point is canceled). A gesture that set out in no direction (a mostly sideways flick) never
 *   dismisses from the snap points: it settles on the snap point it would have closed from.
 */
export type DrawerReleaseDecision =
	| { readonly type: "default" }
	| { readonly type: "settle" }
	| { readonly type: "close"; readonly direction: SwipeDirection }
	| { readonly type: "snap"; readonly point: ResolvedDrawerSnapPoint }
	| { readonly type: "close-from-snap" };

/** A drawer being swiped open: its swipe movement and how far open it is. */
export interface SwipeAreaMovement {
	readonly x: number;
	readonly y: number;
	/** How far open the popup is, from 0 to 1. */
	readonly openProgress: number;
	/** The backdrop's `--drawer-swipe-progress`: 1 while closed, 0 once fully open. */
	readonly backdropProgress: number;
}

/** What the swipe area knows at a release. */
export interface SwipeAreaReleaseInput {
	readonly openDirection: SwipeDirection;
	/** The direction the swipe set out in. */
	readonly direction: SwipeDirection | undefined;
	readonly deltaX: number;
	readonly deltaY: number;
	readonly releaseVelocityX: number;
	readonly releaseVelocityY: number;
	readonly threshold: number;
	readonly disabled: boolean;
}

/** A drawer touch from its start, as the arbitration reads it. */
export interface DrawerTouchAxisTrack {
	/** Where the touch started. */
	readonly start: Point;
	/** Whether it started on a cross-axis scroller or a cross-axis swipe-ignore element. */
	readonly hasCrossAxisGestureTarget: boolean;
	/** Whether the swipe may run: decided at a scroll edge (`null` until then). */
	readonly allowSwipe: boolean | null;
	/** Whether the cross axis won: the browser scrolls natively. */
	readonly preserveNativeCrossAxisScroll: boolean;
	/** Whether the drawer's axis won. */
	readonly drawerAxisAttributed: boolean;
}

/** The arbitration of one move: whether to leave it alone, and the touch's state after it. */
export interface TouchAxisArbitration<S extends DrawerTouchAxisTrack> {
	readonly yieldMove: boolean;
	readonly state: S;
}

/** A drawer touch as the move decision reads it: the arbitration's state and its last point. */
export interface DrawerTouchMoveTrack extends DrawerTouchAxisTrack {
	/** Where the touch was on its last move. */
	readonly last: Point;
}

/** What the platform knows about one touch move. */
export interface DrawerTouchMoveInput {
	readonly point: Point;
	/** How many fingers are down (two pinch-zoom). */
	readonly touchCount: number;
	/** Whether the browser can still cancel the move (it hasn't committed to a native scroll). */
	readonly cancelable: boolean;
	/**
	 * Whether the move stays native whatever it does: it adjusts a text selection, or a nested
	 * drawer is open.
	 */
	readonly passThrough: boolean;
	readonly axis: SwipeAxis;
	readonly direction: SwipeDirection;
	/**
	 * The touch's scroll container along the drawer's axis: how far it is scrolled and can be, or
	 * `null` when there is none (the page's own scroller doesn't count).
	 */
	readonly scroll: ScrollMetrics | null;
}

/** What a touch move does, and the touch's state after it. */
export interface DrawerTouchMove<S extends DrawerTouchMoveTrack> {
	readonly state: S;
	/** Whether the move stops here (no page scroll, nothing below sees it). */
	readonly claim: boolean;
	/** Whether the move's default (a native scroll) is prevented. */
	readonly preventDefault: boolean;
	/** Whether the move drives the swipe. */
	readonly feed: boolean;
}

/** What the stack reads from its drawer's dialog. */
export interface DrawerDialogView {
	readonly open: boolean;
	readonly transitionStatus: TransitionStatus;
}

/** What a drawer's stack reads of a drawer nested in it. */
export interface DrawerNestedView {
	/** Whether the nested drawer is present: open, or closing. */
	present(): boolean;
	/** The nested stack's frontmost height (px) while the nested drawer is open; 0 when closed. */
	frontmostHeight(): number;
	/** Whether the nested drawer, or one nested in it, is being swiped. */
	swiping(): boolean;
}

/** What a drawer's stack is given once. */
export interface DrawerStackDeps {
	/** The stack of the drawer this one is nested in, or `null`. */
	readonly parent: DrawerStack | null;
	/** This drawer's dialog, whose open state and transition it reports to the parent. */
	readonly dialog: DrawerDialogView;
}

/** The Drawer.Root props the store reads. The `snapPoint` binding is one of the deps. */
export interface DrawerStoreProps<T extends PlatformTypes> {
	/** The `swipeDirection` prop: the direction a swipe dismisses the drawer in. */
	readonly swipeDirection: SwipeDirection | undefined;
	/** The `snapPoints` prop: the positions the drawer can rest at. */
	readonly snapPoints: readonly DrawerSnapPoint[] | undefined;
	/** The `snapToSequentialPoints` prop: a release moves to the next snap point only. */
	readonly snapToSequentialPoints: boolean | undefined;
	/** The `defaultSnapPoint` prop: the snap point a closed drawer opens at. */
	readonly defaultSnapPoint: DrawerSnapPoint | null | undefined;
	/** Called before the active snap point changes; it may cancel the change. */
	readonly onSnapPointChange:
		| ((
				snapPoint: DrawerSnapPoint | null,
				details: DrawerRootSnapPointChangeEventDetails<T>,
		  ) => void)
		| undefined;
	/** The Root's `onOpenChange`, which the drawer's dialog calls through {@link DrawerStore.handleOpenChange}. */
	readonly onOpenChange:
		| ((open: boolean, details: DrawerRootChangeEventDetails<T>) => void)
		| undefined;
}

/** What a drawer is given once, from around its Root. */
export interface DrawerStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The `snapPoint` binding. */
	readonly snapPoint: Bound<DrawerSnapPoint | null | undefined>;
	/** The dialog the drawer is: a `DialogStore` of the `drawer` variant. */
	readonly dialog: DialogStore<unknown, T>;
	/** The drawer this one is nested in, whose stack it reports to. */
	readonly parent: DrawerStore<T> | null;
	/** The Drawer.Provider around the drawer, which it tells whether it is open. */
	readonly provider: DrawerProviderStore | null;
}

/** The Drawer.SwipeArea props the store reads. */
export interface DrawerSwipeAreaStoreProps {
	/** The `disabled` prop: the area takes no swipes. */
	readonly disabled: boolean;
	/** The `swipeDirection` prop: the direction a swipe opens the drawer in. */
	readonly swipeDirection: SwipeDirection | undefined;
}

/** What a swipe area is given once, when it is built. */
export interface DrawerSwipeAreaStoreDeps<T extends PlatformTypes> {
	/** The drawer the area opens. */
	readonly drawer: DrawerStore<T>;
}
