import type {
	Align,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	Side,
} from "@sohedra/primitives-core/foundation/position";
import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps } from "../kernel/index.js";

/** A box in cells: `x` and `y` its top-left corner on the screen. */
export interface Box {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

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
