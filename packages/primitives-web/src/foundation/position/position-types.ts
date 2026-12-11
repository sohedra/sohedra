import type { Middleware, VirtualElement } from "@floating-ui/dom";
import type {
	Align,
	AnchoredViewportState,
	CollisionAvoidance,
	LazyFlip,
	OffsetFunction,
	Padding,
	PositionerMiddlewareOptions,
	Side,
	PositionPopupView,
} from "@sohedra/primitives-core/foundation/position";
import type { HTMLAttributes } from "svelte/elements";

import type { Props, SohedraComponentProps, WebTypes } from "../kernel/index.js";
import type { PopupLayoutStore } from "./position-popup-layout-store.svelte.js";

// The positioning types every anchored popup's public props use, from core and of the web's own.
export type { Align, CollisionAvoidance, OffsetFunction, Padding, Side };

/** An element or a rectangle that delimits the area a popup is confined to. */
export type Boundary =
	| "clipping-ancestors"
	| Element
	| Element[]
	| { x: number; y: number; width: number; height: number };

/** An anchor: an element, a virtual element, or a function returning one. */
export type PositionerAnchor =
	| Element
	| VirtualElement
	| null
	| (() => Element | VirtualElement | null);

/** A Positioner's placement options, as a plain object the part builds from its props. */
export interface PositionerOptions {
	/** The element the popup is placed against, when it isn't the trigger. */
	readonly anchor?: PositionerAnchor | undefined;
	/** The CSS position strategy. */
	readonly positionMethod?: "absolute" | "fixed" | undefined;
	/** The side of the anchor the popup is placed on. */
	readonly side?: Side | undefined;
	/** The distance between the anchor and the popup, in pixels. */
	readonly sideOffset?: number | OffsetFunction | undefined;
	/** How the popup is aligned to its side. */
	readonly align?: Align | undefined;
	/** The offset along the alignment axis, in pixels. */
	readonly alignOffset?: number | OffsetFunction | undefined;
	/** The area the popup is kept within. */
	readonly collisionBoundary?: Boundary | undefined;
	/** The space between the popup and the edges of its collision boundary, in pixels. */
	readonly collisionPadding?: Padding | undefined;
	/** Whether the popup stays in view after the anchor scrolls out of it. */
	readonly sticky?: boolean | undefined;
	/** The minimum distance between the arrow and the popup's edges, in pixels. */
	readonly arrowPadding?: number | undefined;
	/** Whether the popup stops following the anchor's layout shifts. */
	readonly disableAnchorTracking?: boolean | undefined;
	/** How the popup handles collisions, per axis. */
	readonly collisionAvoidance: CollisionAvoidance;
	/** Whether the popup stays mounted while closed. */
	readonly keepMounted: boolean;
	/** Whether the text direction is right to left, which logical sides follow. */
	readonly rtl: boolean;
	/** The layout a Viewport inside measures (sizes, far-edge placement). */
	readonly layout?: PopupLayoutStore | undefined;
	/** Whether the Positioner lets pointer input through (`pointer-events: none`). */
	readonly inert?: boolean | undefined;
	/** Positions against one line box of a wrapped anchor (a preview card's link). */
	readonly inline?: Middleware | undefined;
	/**
	 * Overrides of the shift collision avoidance sets up (a navigation menu shifts within the
	 * layout viewport).
	 */
	readonly shift?: PositionerMiddlewareOptions["shift"];
	/**
	 * Keeps a flipped placement while mounted, so content resizing the popup doesn't flip it back:
	 * `true` keeps the side, `'placement'` the alignment too. @default false
	 */
	readonly lazyFlip?: LazyFlip | undefined;
	/**
	 * The element the internal backdrop cuts out, so it stays pressable (a menubar's menu cuts out
	 * the menubar). The active trigger when not given.
	 */
	readonly backdropCutout?: Element | null | undefined;
}

/**
 * The public props of an anchored popup's Positioner part. A kind's props extend these and declare
 * again only a member whose default differs, with its own `@default`.
 */
export interface AnchoredPositionerProps<State> extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	State,
	HTMLDivElement
> {
	/**
	 * An element to position the popup against. By default, the popup is positioned against the
	 * trigger.
	 */
	anchor?: PositionerAnchor | undefined;
	/**
	 * Determines which CSS `position` property to use.
	 * @default 'absolute'
	 */
	positionMethod?: "absolute" | "fixed" | undefined;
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
	 * An element or a rectangle that delimits the area that the popup is confined to.
	 * @default 'clipping-ancestors'
	 */
	collisionBoundary?: Boundary | undefined;
	/**
	 * Additional space to maintain from the edge of the collision boundary.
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

/** The placement props a user sets on a component's Positioner part. */
export type AnchoredPositionerPlacement = Partial<
	Pick<
		PositionerOptions,
		| "anchor"
		| "positionMethod"
		| "side"
		| "sideOffset"
		| "align"
		| "alignOffset"
		| "collisionBoundary"
		| "collisionPadding"
		| "sticky"
		| "arrowPadding"
		| "disableAnchorTracking"
		| "collisionAvoidance"
	>
>;

export interface Positioner {
	/**
	 * For the Positioner element: as an attachment inside, its positioning while the popup is
	 * mounted.
	 */
	readonly props: Props;
	/** The Positioner element's inline style (position, transform and CSS variables). */
	readonly style: string;
	/** The internal backdrop's inline style, with the active trigger (or the cutout) cut out. */
	readonly backdropStyle: string;
}

/** A Viewport's options, as a plain object the part builds from its Positioner. */
export interface ViewportOptions {
	/** The side the enclosing Positioner placed the popup on. */
	readonly side: Side;
}

export interface Viewport {
	/** The Viewport part's state, from its content store in core. */
	readonly state: AnchoredViewportState;
	/** Changes when the content has to be created anew: the part keys its content on it. */
	readonly contentKey: number;
	/**
	 * For the container of the current content: `data-current`, its starting style while it
	 * transitions in, and an attachment.
	 */
	readonly current: HTMLAttributes<HTMLDivElement>;
	/**
	 * For the inert container of the previous content: `data-previous`, its size and ending style,
	 * and an attachment.
	 */
	readonly previous: HTMLAttributes<HTMLDivElement>;
}

export interface AnchoredScrollLockOptions {
	/** Whether the popup asks for the page's scroll to be locked. */
	readonly enabled: boolean;
	/** Whether the popup was opened by touch: then it locks only when it spans the viewport. */
	readonly touchOpen: boolean;
	/** The Positioner's element, whose width a touch opening measures. */
	readonly positionerElement: HTMLElement | null;
	/** The trigger, whose document's scroll is locked. */
	readonly triggerElement: Element | null;
}

/** What the cursor wiring reads of a popup that follows the cursor. */
export type CursorTrackingPopupView = Pick<
	PositionPopupView<WebTypes>,
	"openEvent" | "openEventType" | "anchorElement" | "positionerElement" | "positionerClaim"
>;

/** What `useCursorTrackingTrigger` returns. */
export interface CursorTrackingTrigger {
	/** For the trigger element: the pointer's type and its position over the trigger. */
	readonly props: Props;
}

/** What `usePageScrollLock` reads, from its options function. */
export interface PageScrollLockOptions {
	/** Whether the page scroll is locked now. */
	readonly enabled: boolean;
	/** The element whose document is locked (the popup's). */
	readonly element: Element | null;
}

/**
 * The placement options of one computation, as plain values. `side`, `rtl` and `arrowElement`
 * are read again while the computation runs, so an object that keeps them current also sees an
 * Arrow that registered just after the computation started.
 */
export interface MiddlewareOptions extends PositionerMiddlewareOptions {
	/** The area the popup is kept within. */
	readonly collisionBoundary: Boundary;
	/** Whether a Viewport asks for the popup to be measured from its far edges. */
	readonly adaptiveOrigin: boolean;
	/** The Arrow part's element. */
	readonly arrowElement: HTMLElement | null;
	/** Positions against one line box of a wrapped anchor; runs first. */
	readonly inline?: Middleware | undefined;
}

export interface Dimensions {
	width: number;
	height: number;
}
