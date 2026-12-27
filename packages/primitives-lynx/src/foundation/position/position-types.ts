import type {
	Align,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	PositionedPopupView,
	PlaceRequest,
	PositionerMiddlewareOptions,
	Side,
} from "@sohedra/primitives-core/foundation/position";
import type { LynxElements, LynxElement } from "@sohedra/svelte-lynx";

import type { LynxTypes, Props, SohedraComponentProps } from "../kernel/index.js";

/** A box: `x` and `y` its top-left corner. */
export interface Box {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** Where an anchored popup goes: its Positioner's placement props. */
export interface AnchoredPositionerPlacement {
	/**
	 * An element to position the popup against; Lynx takes no virtual one. By default, the popup is positioned against the
	 * trigger.
	 */
	anchor?: LynxElement | null | undefined;
	/**
	 * Which side of the anchor element to align the popup against. May automatically change to
	 * avoid collisions.
	 * @default 'bottom'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in pixels. Also accepts a function that returns
	 * the distance to read the dimensions of the anchor and positioner elements, along with its
	 * side and alignment.
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'center'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in pixels. Also accepts a function that returns
	 * the offset to read the dimensions of the anchor and positioner elements, along with its side
	 * and alignment.
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * Additional space to maintain from the edge of the screen when applying collision avoidance.
	 * @default 5
	 */
	collisionPadding?: Padding | undefined;
	/**
	 * Whether to maintain the popup in the viewport after the anchor element was scrolled out of
	 * view.
	 * @default false
	 */
	sticky?: boolean | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup. Use it to
	 * prevent the arrow element from hanging out of the rounded corners of a popup.
	 * @default 5
	 */
	arrowPadding?: number | undefined;
	/**
	 * Whether to disable the popup from tracking any layout shift of its positioning anchor.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/**
	 * Determines how to handle collisions when positioning the popup.
	 * @default { fallbackAxisSide: 'end' }
	 */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

/**
 * The props of an anchored popup's Positioner: its view's attributes, except those it sets itself,
 * and its placement. The popup's layer lies on the screen, which is its collision boundary
 * (`collisionBoundary`), placed one way (`positionMethod`).
 */
export interface AnchoredPositionerProps<State>
	extends
		AnchoredPositionerPlacement,
		SohedraComponentProps<Omit<LynxElements["view"], "event-through">, State> {}

/** What a popup is placed against: an element, or a place on the page, as a touch has. */
export type PositionerAnchor = LynxElement | Box;

/** What `usePositioner` reads of the popup it places. */
export interface PositionerPopupView extends Pick<
	PositionedPopupView<LynxTypes>,
	"mounted" | "anchorElement"
> {
	setPositionerElement(element: LynxElement | null): void;
}

/** What `usePositioner` is told, live. */
export interface PositionerOptions {
	/** Where the popup goes: core's placement options, with their defaults filled in. */
	readonly placement: PositionerMiddlewareOptions & Pick<PlaceRequest, "lazyFlip">;
	/** What it is placed against, when that isn't the popup's own anchor. */
	readonly anchor: PositionerAnchor | null | undefined;
	/** Whether the popup stops following the anchor's layout shifts. */
	readonly disableAnchorTracking: boolean;
	/**
	 * The element the popup lies in, for one that isn't right in a layer: a layer starts where the screen
	 * does.
	 */
	readonly around?: LynxElement | null | undefined;
}

/** What `usePositioner` returns, for the Positioner's element. */
export interface Positioner {
	/** Its place, and what hears its layout. */
	readonly props: Props;
	/** Hands the element over, for `{@attach}`. */
	readonly attach: (element: LynxElement) => () => void;
	/** What the popup was last placed against, once it was. */
	readonly placedAt: PositionerAnchor | null;
	/** For `Part`'s `after`: the popup's taps. */
	readonly after: Props;
}
