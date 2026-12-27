// The words of placement: sides, alignment, how a popup avoids collisions, its offset and
// padding, the measured position a Positioner shares with its parts, and the state of the parts
// every anchored popup has.

import type {
	MiddlewareReturn,
	Platform as LayoutPlatform,
	RootBoundary,
	MiddlewareState,
	SideObject,
	Middleware,
} from "@floating-ui/core";

import type { ClaimedValue, InstantType, InteractionType, PlatformTypes } from "../kernel/index.js";
import type { PopupBaseView } from "../popup-base/index.js";
import type { TransitionStatus } from "../presence/index.js";
import type { PositionerStore } from "./position-positioner-store.svelte.js";

/** The side of the anchor a popup is placed on, logical sides included. */
export type Side = "top" | "bottom" | "left" | "right" | "inline-end" | "inline-start";

/** The alignment of a popup relative to its side. */
export type Align = "start" | "center" | "end";

/** A physical side. */
export type PhysicalSide = "top" | "right" | "bottom" | "left";

/** How a positioned popup avoids collisions with its boundary. */
export type CollisionAvoidance =
	| {
			/**
			 * How to avoid collisions on the side axis.
			 * - `'flip'`: If there is not enough space, place the popup on the opposite side.
			 * - `'none'`: Keep the preferred side even if it overflows.
			 */
			side?: "flip" | "none" | undefined;
			/**
			 * How to avoid collisions on the align axis.
			 * - `'flip'`: If there is not enough space, swap `'start'` and `'end'` alignment.
			 * - `'shift'`: Keep the alignment and shift the popup to fit within the boundary.
			 * - `'none'`: Keep the preferred alignment even if it overflows.
			 */
			align?: "flip" | "shift" | "none" | undefined;
			/**
			 * If both sides on the preferred axis do not fit, whether to fall back to a side on the
			 * perpendicular axis, and which logical side to prefer (`'start'`, `'end'`, or `'none'`
			 * for no fallback).
			 */
			fallbackAxisSide?: "start" | "end" | "none" | undefined;
	  }
	| {
			/**
			 * How to avoid collisions on the side axis.
			 * - `'shift'`: Keep the preferred side and shift the popup to fit within the boundary.
			 * - `'none'`: Keep the preferred side even if it overflows.
			 */
			side?: "shift" | "none" | undefined;
			/**
			 * How to avoid collisions on the align axis.
			 * - `'shift'`: Keep the alignment and shift the popup to fit within the boundary.
			 * - `'none'`: Keep the preferred alignment even if it overflows.
			 */
			align?: "shift" | "none" | undefined;
			/**
			 * If both sides on the preferred axis do not fit, whether to fall back to a side on the
			 * perpendicular axis, and which logical side to prefer (`'start'`, `'end'`, or `'none'`
			 * for no fallback).
			 */
			fallbackAxisSide?: "start" | "end" | "none" | undefined;
	  };

/** A padding: one number for every side, or a number per side. */
export type Padding =
	| number
	| {
			readonly top?: number | undefined;
			readonly right?: number | undefined;
			readonly bottom?: number | undefined;
			readonly left?: number | undefined;
	  };

/** An offset, or a function of the placement and sizes returning one. */
export type OffsetFunction = (data: {
	side: Side;
	align: Align;
	anchor: { width: number; height: number };
	positioner: { width: number; height: number };
}) => number;

/**
 * One axis of a transform origin, measured from the popup's start edge: a percentage of its size,
 * a pixel offset, or both (`percent% + px`).
 */
export interface OriginOffset {
	readonly percent?: number | undefined;
	readonly px?: number | undefined;
}

/**
 * Where a popup's right or bottom edge stays while its size changes, from the left or top of the
 * area it is positioned in. Neither is set when its near edges stay.
 */
export interface FarEdges {
	readonly right?: number | undefined;
	readonly bottom?: number | undefined;
}

/**
 * The measured position of a popup: written by the platform after each computation and
 * read by the Positioner, Popup and Arrow, which derive their styles and data attributes from it.
 */
export interface MeasuredPosition {
	/** Whether the position was computed for the current opening. */
	readonly isPositioned: boolean;
	readonly x: number;
	readonly y: number;
	readonly strategy: "absolute" | "fixed";
	/** The rendered side, logical when a logical side was asked for. */
	readonly side: Side;
	readonly physicalSide: PhysicalSide;
	readonly align: Align;
	readonly anchorHidden: boolean;
	readonly arrow: {
		readonly x?: number | undefined;
		readonly y?: number | undefined;
		readonly centerOffset: number;
	} | null;
	/** The space between the anchor and the collision boundary, once measured. */
	readonly availableWidth?: number | undefined;
	readonly availableHeight?: number | undefined;
	/** The anchor's size, snapped to device pixels, once measured. */
	readonly anchorWidth?: number | undefined;
	readonly anchorHeight?: number | undefined;
	/** Where the popup grows from (for animations), once measured. */
	readonly transformOrigin?: { readonly x: OriginOffset; readonly y: OriginOffset } | undefined;
	/** The far edges the popup keeps while it resizes, when a Viewport asks for an adaptive origin. */
	readonly farEdges?: FarEdges | undefined;
}

/** An anchored popup's Positioner part's state. */
export interface AnchoredPositionerState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the anchor element is hidden. */
	anchorHidden: boolean;
	/** Why CSS transitions are skipped, if they are. */
	instant: InstantType;
}

/** An anchored popup's Popup part's state: the popup's open state, its Positioner's placement. */
export interface AnchoredPopupState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Why CSS transitions are skipped, if they are. */
	instant: InstantType;
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** An anchored popup's Arrow part's state. */
export interface AnchoredArrowState {
	/** Whether the popup is currently open. */
	open: boolean;
	/** The side of the anchor the component is placed on. */
	side: Side;
	/** The alignment of the component relative to the anchor. */
	align: Align;
	/** Whether the arrow cannot be centered on the anchor. */
	uncentered: boolean;
}

/** An anchored popup's Viewport part's state. */
export interface AnchoredViewportState {
	/** The direction the content moved in when the active trigger changed. */
	activationDirection: string | undefined;
	/** Whether the viewport is transitioning between contents. */
	transitioning: boolean;
	/** Why CSS transitions are skipped, if they are. */
	instant: InstantType;
}

/**
 * The defaults of a popup kind's Positioner where they differ from every popup's, for the user's
 * `align`, `collisionAvoidance` and `positionMethod` props.
 */
export interface PositionPlacement {
	readonly align?: Align | undefined;
	readonly collisionAvoidance?: CollisionAvoidance | undefined;
	readonly positionMethod?: "absolute" | "fixed" | undefined;
}

/** A popup as its placement sees it. */
export interface PositionPopupView<
	T extends PlatformTypes = PlatformTypes,
> extends PopupBaseView<T> {
	/** The kind's default side and Positioner defaults. */
	readonly behavior: {
		readonly side?: Side | undefined;
		readonly placement?: PositionPlacement | undefined;
	};
	/** How the popup was opened, while it is open. */
	readonly openMethod: InteractionType | null;
	/** Why the popup skips its transitions now (`data-instant`). */
	readonly instantType: InstantType;
	/** The Popup part's element. */
	readonly popupElement: T["element"] | null;
	/** The id of the trigger the popup belongs to. */
	readonly activeTriggerId: string | null;
	/** The active trigger element, while the popup is mounted. */
	readonly activeTriggerElement: T["element"] | null;
	/** The popup's move from one trigger to another. */
	readonly activeTrigger: {
		readonly triggerChanging: boolean;
		beginTriggerChange(): void;
		cancelTriggerChange(): void;
		closeTriggerChange(): void;
		finishTriggerChange(): void;
		forgetLastTrigger(): void;
	};
	/** The active trigger's payload; compared by identity only. */
	readonly payload: unknown;
	/** The mounted Positioner's measured state. */
	readonly positionerClaim: ClaimedValue<PositionerStore<T>>;
	/** Whether the page scroll is locked now. */
	readonly anchoredScrollLockEnabled: boolean;
	/** Whether the Positioner lets pointer input through. */
	readonly positionerIgnoresPointer: boolean;
	/**
	 * Whether the Positioner is `inert`: out of the accessibility tree and the focus order, as a
	 * popup that closes is while its exit animations run.
	 */
	readonly positionerInert: boolean;
	setPositionerElement(element: T["element"] | null): void;
	/** Adds the popup's node to the popup tree under `parentId`; returns the removal. */
	joinPopupTree(id: string, parentId: string | null): () => void;
}

/** The alignment a placement carries; a centred one carries none. */
export type Alignment = "start" | "end";

/** A physical side with an optional alignment: `bottom`, `bottom-start`. */
export type Placement = PhysicalSide | `${PhysicalSide}-${Alignment}`;

export interface Size {
	readonly width: number;
	readonly height: number;
}

export interface Rect extends Size {
	readonly x: number;
	readonly y: number;
}

/** A distance per side. */
export interface SideDistances {
	readonly top: number;
	readonly right: number;
	readonly bottom: number;
	readonly left: number;
}

/** The placement a Positioner asks for, before anything is measured. */
export interface PositionerRequest {
	readonly side: Side;
	readonly align: Align;
	readonly rtl: boolean;
}

/** What lazy flipping keeps of a flipped placement: `true` its side, `'placement'` its alignment too. */
export type LazyFlip = boolean | "placement";

/** How one computation avoids collisions: what flips, what shifts, and which runs first. */
export interface CollisionPlan {
	/** `null` when the popup never flips. */
	readonly flip: {
		readonly mainAxis: boolean;
		readonly crossAxis: "alignment" | false;
		readonly fallbackAxisSide: "start" | "end" | "none";
	} | null;
	/** `null` when the popup never shifts. */
	readonly shift: {
		readonly mainAxis: boolean;
		readonly crossAxis: boolean;
		/** Whether the shift stops before the arrow leaves the anchor. */
		readonly limited: boolean;
	} | null;
	/** Whether the shift runs before the flip. */
	readonly shiftFirst: boolean;
	/** Whether the popup can shift along the side's own axis (sticky, or a side that shifts). */
	readonly crossAxisShiftEnabled: boolean;
}

/** What placing an arrow needs: the popup's position, the two rectangles and the arrow's size. */
export interface ArrowInput {
	readonly placement: string;
	/** The popup's position so far. */
	readonly x: number;
	readonly y: number;
	readonly anchor: Rect;
	readonly popup: Size;
	/** The popup's inner size; along an axis where it is zero, its outer size counts. */
	readonly popupClient: Size;
	readonly arrow: Size;
	readonly padding: SideDistances;
	/** Whether this computation already placed the arrow once. */
	readonly placed: boolean;
}

export interface ArrowPlacement {
	/** The axis the arrow moves along. */
	readonly axis: "x" | "y";
	/** The arrow's offset from the popup's start edge. */
	readonly offset: number;
	/** How far the arrow is from pointing at the anchor's centre. */
	readonly centerOffset: number;
	/**
	 * Whether the popup itself moves along `axis`, for an anchor too small for the arrow's padding.
	 * It moves once: the computation then runs again.
	 */
	readonly movesPopup: boolean;
	/** How far it moves; zero when it doesn't. */
	readonly alignmentOffset: number;
}

/** What the transform origin of one computation depends on. */
export interface TransformOriginInput {
	readonly placement: string;
	/** Whether the popup has an Arrow part. */
	readonly hasArrow: boolean;
	/** The Arrow's inner size; zeros without one. */
	readonly arrow: Size;
	/** The arrow's offsets from {@link placeArrow}, real or virtual. */
	readonly arrowOffset: { readonly x?: number | undefined; readonly y?: number | undefined };
	/** How far collision avoidance shifted the popup. */
	readonly shift: { readonly x: number; readonly y: number };
	/** Whether the popup's own text direction is right to left. Read only for an aligned popup. */
	readonly rtl: boolean;
	readonly sideOffset: number;
	readonly crossAxisShiftEnabled: boolean;
	readonly anchor: Rect;
	/** The popup's top edge. */
	readonly y: number;
}

/** What a Positioner's state reads of its part. */
export interface PositionerStoreProps {
	/** Whether the popup stays mounted while closed (its Portal's `keepMounted`). */
	readonly keepMounted: boolean;
}

/**
 * What a Positioner reads of the popup it places: every popup's store, and an anchored toast,
 * which has no trigger.
 */
export interface PositionedPopupView<T extends PlatformTypes = PlatformTypes> extends Pick<
	PositionPopupView<T>,
	| "open"
	| "mounted"
	| "transitionStatus"
	| "instantType"
	| "anchorElement"
	| "activeTriggerElement"
	| "positionerElement"
> {
	/** The bookkeeping a move to another trigger runs through. */
	readonly activeTrigger: Pick<
		PositionPopupView<T>["activeTrigger"],
		"beginTriggerChange" | "cancelTriggerChange" | "closeTriggerChange" | "forgetLastTrigger"
	>;
}

/** What a Positioner's state is given once. */
export interface PositionerStoreDeps<T extends PlatformTypes = PlatformTypes> {
	/** The position before the first computation. */
	readonly initial: MeasuredPosition;
	/** The popup the Positioner places. */
	readonly popup: PositionedPopupView<T>;
}

/** The axis a popup follows the pointer on. */
export type CursorTrackingAxis = "x" | "y" | "both";

/** What cursor tracking reads of the popup it positions. */
export type CursorTrackingView<T extends PlatformTypes = PlatformTypes> = Pick<
	PositionPopupView<T>,
	"open" | "positionerElement"
>;

/** A popup's cursor tracking props, read inside its deriveds. */
export interface CursorTrackingProps {
	/** Whether the popup follows the pointer. */
	readonly enabled: boolean;
	/** The axis it follows the pointer on. */
	readonly axis: CursorTrackingAxis;
}

/** What a popup's cursor tracking is given once. */
export interface CursorTrackingDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup it positions. */
	readonly popup: CursorTrackingView<T>;
	/** Positions the popup against `reference`; `null` gives it its anchor back. */
	readonly setReference: (reference: object | null) => void;
}

/** A step's answer: now, or once the platform has measured what it needs. */
export type StepResult = MiddlewareReturn | Promise<MiddlewareReturn>;

/**
 * The placement options of one computation. `side` and `rtl` are read while it runs, so an object
 * that keeps them current is followed; the others are read once, when the steps are built.
 */
export interface PositionerMiddlewareOptions {
	/** The side the popup is asked for. */
	readonly side: Side;
	/** How the popup is aligned to its side. */
	readonly align: Align;
	/** Whether the text direction is right to left, which logical sides follow. */
	readonly rtl: boolean;
	/** The distance between the anchor and the popup, in pixels. */
	readonly sideOffset: number | OffsetFunction;
	/** The offset along the alignment axis, in pixels. */
	readonly alignOffset: number | OffsetFunction;
	/** Whether the popup stays in view after the anchor scrolls out of it. */
	readonly sticky: boolean;
	/** The minimum distance between the arrow and the popup's edges, in pixels. */
	readonly arrowPadding: number;
	/** The space between the popup and the edges of its collision boundary, in pixels. */
	readonly collisionPadding: Padding;
	/** How the popup handles collisions, per axis. */
	readonly collisionAvoidance: CollisionAvoidance;
	/**
	 * Overrides of the shift collision avoidance sets up (a context menu shifts along both axes
	 * within the layout viewport, so it stays at the pointer instead of flipping).
	 */
	readonly shift?:
		| {
				/** Shifts along the cross axis too, and never flips to the other side. */
				readonly crossAxis?: boolean | undefined;
				/** The root boundary the shift keeps the popup within. */
				readonly rootBoundary?: RootBoundary | undefined;
		  }
		| undefined;
}

/** The arrow as a platform measured it for placing it. */
export interface ArrowMeasure {
	/** Whether the popup has an Arrow part. Without one a virtual arrow is placed, with no padding. */
	readonly present: boolean;
	readonly size: Size;
	/** The popup's inner size; along an axis where it is zero, its outer size counts. */
	readonly popupClient: Size;
}

/** How a platform measures the Arrow part, at each point a step reads it. */
export interface PositionerArrow {
	/** Its outer size, which a limited shift keeps on the anchor; `null` without an Arrow part. */
	box(): Size | null;
	/** Its inner size, whose centre the popup grows from; `null` without an Arrow part. */
	inner(): Size | null;
	/**
	 * Measures it for placing, now or asynchronously, and hands the measurement to `place`. Without
	 * an Arrow part a virtual one is measured, because the transform origin is taken from it.
	 */
	measure(state: MiddlewareState, place: (arrow: ArrowMeasure) => MiddlewareReturn): StepResult;
}

/** What a platform adds to the steps: how it measures, and steps of its own at either end. */
export interface PlatformPositioning {
	/**
	 * How much more room than it needs a popup must have on its side, or it flips.
	 * @default 1
	 */
	readonly flipBias?: number | undefined;
	readonly arrow: PositionerArrow;
	/**
	 * Measures how far the anchor overflows the area it is clipped to and hands that to `next`.
	 * Floating UI measures it asynchronously and core never awaits, so the platform waits.
	 */
	anchorOverflow(
		state: MiddlewareState,
		next: (overflow: SideObject) => MiddlewareReturn,
	): StepResult;
	/** The area flip, shift and size keep the popup in, handed to the library as it is. */
	readonly boundary?: unknown;
	/**
	 * The device pixel ratio of the screen `floating` is on, which the anchor's size and the
	 * position are snapped to; unsnapped without.
	 */
	devicePixelRatio?(floating: unknown): number;
	/** Called by the size step once `measured` holds the room the popup has. */
	sized?(state: MiddlewareState & { availableWidth: number; availableHeight: number }): void;
	/** The popup's own text direction, read only when the transform origin asks; `rtl` without. */
	popupRtl?(state: MiddlewareState): boolean;
	/** A step that runs before every other one. */
	readonly first?: Middleware | null | undefined;
	/** A step that runs after every other one. */
	readonly last?: Middleware | null | undefined;
}

/**
 * How a platform measures one placement: Floating UI's platform, whose reads may be asynchronous,
 * and the measurements core's steps ask for. Each platform's `position-measure.ts` implements it.
 */
export interface PositionMeasure extends LayoutPlatform, PlatformPositioning {}

/** One placement core computes: the popup, its anchor, and the options it is placed with. */
export interface PlaceRequest extends PositionerMiddlewareOptions {
	/** The element the popup is placed against, as the platform's measure reads it. */
	readonly anchor: unknown;
	/** The popup's positioned element. */
	readonly floating: unknown;
	readonly strategy: "absolute" | "fixed";
	/** A placement lazy flipping kept for this opening, if any. */
	readonly kept?: string | null | undefined;
	readonly lazyFlip?: LazyFlip | undefined;
}

/** A computed placement: the position, and the placement asked for and the one rendered. */
export interface Placed {
	readonly position: MeasuredPosition;
	readonly requested: Placement;
	readonly rendered: Placement;
}

/** What the steps measured during one computation. */
export interface Measured {
	availableWidth?: number;
	availableHeight?: number;
	anchorWidth?: number;
	anchorHeight?: number;
	transformOrigin?: { x: OriginOffset; y: OriginOffset };
	anchorHidden?: boolean;
}

/** What the content key last settled on: the trigger and payload it was created for. */
export interface ContentKey {
	readonly triggerId: string | null;
	readonly payload: unknown;
	/** The trigger id changed but its payload didn't (yet): it is expected an update later. */
	readonly pendingPayload: boolean;
	readonly key: number;
}

/** The distance between the centres of the trigger the popup left and the one it went to. */
export interface TriggerOffset {
	readonly horizontal: number;
	readonly vertical: number;
}

/** What a popup Viewport's content bookkeeping is given once. */
export interface ViewportContentDeps<T extends PlatformTypes = PlatformTypes> {
	/** The popup the Viewport is in: its trigger and payload are compared by identity only. */
	readonly popup: Pick<
		PositionPopupView<T>,
		"open" | "mounted" | "activeTriggerId" | "activeTriggerElement" | "payload" | "instantType"
	>;
	/** Measures how far the centre of `to` lies from the centre of `from`: the platform's layout read. */
	readonly measureTriggerOffset: (from: T["element"], to: T["element"]) => TriggerOffset;
}

/** The open popup moving its content from one trigger to another. */
export interface ViewportTriggerChange<T extends PlatformTypes = PlatformTypes> {
	readonly from: T["element"];
	readonly to: T["element"];
}
