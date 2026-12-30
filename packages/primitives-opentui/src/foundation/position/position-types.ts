import type { PopupBaseView } from "@sohedra/primitives-core/foundation/popup-base";
import type {
	Align,
	CollisionAvoidance,
	CursorTracking,
	OffsetFunction,
	Padding,
	PositionedPopupView,
	PlaceRequest,
	PositionerMiddlewareOptions,
	Side,
} from "@sohedra/primitives-core/foundation/position";
import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes, Props, SohedraComponentProps } from "../kernel/index.js";

/** A box in cells: `x` and `y` its top-left corner on the screen. */
export interface Box {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** What a popup that follows the mouse is placed against: the mouse's cell, on the axis it follows. */
export interface CursorAnchor {
	readonly cursorBox: Box;
}

/** What a popup is placed against. */
export type PositionerAnchor = OpenTUIElement | CursorAnchor;

/** Where an anchored popup goes: its Positioner's placement props. */
export interface AnchoredPositionerPlacement {
	/**
	 * An element to position the popup against. By default, the popup is positioned against the
	 * trigger.
	 */
	anchor?: OpenTUIElement | null | undefined;
	/**
	 * Which side of the anchor element to align the popup against. May automatically change to
	 * avoid collisions.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in cells.
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'center'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in cells.
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * Additional space to maintain from the edge of the screen when applying collision avoidance.
	 * @default 0
	 */
	collisionPadding?: Padding | undefined;
	/**
	 * Whether to maintain the popup in the viewport after the anchor element was scrolled out of
	 * view.
	 * @default false
	 */
	sticky?: boolean | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup.
	 * @default 0
	 */
	arrowPadding?: number | undefined;
	/**
	 * Whether to disable the popup from tracking the anchor's resizes.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/** Determines how to handle collisions when positioning the popup. */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

/**
 * The props of an anchored popup's Positioner, in cells: its box's options, except the place it
 * sets itself, and its placement. The popup's layer lies on the screen, which is its collision
 * boundary (`collisionBoundary`), placed one way (`positionMethod`).
 */
export interface AnchoredPositionerProps<State>
	extends
		AnchoredPositionerPlacement,
		SohedraComponentProps<
			Omit<OpenTUIElements["box"], "position" | "left" | "top" | "visible" | "opacity">,
			State
		> {}

/** What following the mouse reads of its popup. */
export type TrackedPopupView = PopupBaseView<OpenTUITypes> & {
	/** Whether the popup leaves the mouse to what is below it. */
	readonly positionerIgnoresPointer: boolean;
};

/** The popup's cursor tracking. */
export type CursorView = CursorTracking<OpenTUITypes>;

/** What a trigger of a popup that follows the mouse reads, from its options function. */
export interface CursorTrackingOptions {
	/** The popup the trigger reads now. */
	readonly popup: TrackedPopupView;
	/** The popup's cursor tracking. */
	readonly cursor: CursorView;
	/** The trigger element. */
	readonly triggerElement: OpenTUIElement | null;
	/** Whether the trigger tells of the mouse now. */
	readonly enabled: boolean;
}

/** What `usePositioner` reads of the popup it places. */
export interface PositionerPopupView extends Pick<
	PositionedPopupView<OpenTUITypes>,
	"mounted" | "anchorElement"
> {
	setPositionerElement(element: OpenTUIElement | null): void;
}

/** What `usePositioner` is told, live. */
export interface PositionerOptions {
	/** Where the popup goes: core's placement options, with their defaults filled in. */
	readonly placement: PositionerMiddlewareOptions & Pick<PlaceRequest, "lazyFlip">;
	/** What it is placed against, when that isn't the popup's own anchor. */
	readonly anchor: PositionerAnchor | null | undefined;
	/** Whether the popup stops following the anchor's layout shifts. */
	readonly disableAnchorTracking: boolean;
}

/** What `usePositioner` returns, for the Positioner's element. */
export interface Positioner {
	/** Hands the element over, for `{@attach}`. */
	readonly attach: (element: OpenTUIElement) => () => void;
	/** For `Part`'s `after`: its place. */
	readonly after: Props;
}
