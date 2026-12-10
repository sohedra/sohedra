// The words of placement: sides, alignment, how a popup avoids collisions, its offset and
// padding, the measured position a Positioner shares with its parts, and the state of the parts
// every anchored popup has.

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
	/** The edges the position is measured from, when a Viewport asks for an adaptive origin. */
	readonly sides?:
		| { readonly sideX: "left" | "right"; readonly sideY: "top" | "bottom" }
		| undefined;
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
