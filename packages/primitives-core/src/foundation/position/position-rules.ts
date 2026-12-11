// Placing a popup against its anchor, as pure functions: rectangles and plain values in, the
// answer out. The platform measures, asks these, and applies what they say.

import type {
	Align,
	CollisionAvoidance,
	OriginOffset,
	Padding,
	PhysicalSide,
	MeasuredPosition,
	Side,
	Alignment,
	Placement,
	Size,
	Rect,
	SideDistances,
	PositionerRequest,
	LazyFlip,
	CollisionPlan,
	ArrowInput,
	ArrowPlacement,
	TransformOriginInput,
} from "./position-types.js";

/** What a Positioner part uses for the placement props its user leaves out. */
export const POSITIONER_DEFAULTS = {
	align: "center",
	sideOffset: 0,
	alignOffset: 0,
	collisionPadding: 5,
	collisionAvoidance: { fallbackAxisSide: "end" },
	sticky: false,
	arrowPadding: 5,
} as const satisfies {
	align: Align;
	sideOffset: number;
	alignOffset: number;
	collisionPadding: Padding;
	collisionAvoidance: CollisionAvoidance;
	sticky: boolean;
	arrowPadding: number;
};

/**
 * The collision avoidance of a list popup that drops down from its trigger: it flips to the other
 * side of the trigger, never to the cross axis.
 */
export const DROPDOWN_COLLISION_AVOIDANCE: CollisionAvoidance = { fallbackAxisSide: "none" };

/** The physical side a requested (possibly logical) side resolves to. */
export function physicalSide(side: Side, rtl: boolean): PhysicalSide {
	switch (side) {
		case "inline-end":
			return rtl ? "left" : "right";
		case "inline-start":
			return rtl ? "right" : "left";
		default:
			return side;
	}
}

/** The side a Positioner reports for a rendered physical side: logical when asked logically. */
export function logicalSide(requested: Side, rendered: PhysicalSide, rtl: boolean): Side {
	const isLogical = requested === "inline-start" || requested === "inline-end";
	if (rendered === "right") {
		return isLogical ? (rtl ? "inline-start" : "inline-end") : "right";
	}
	if (rendered === "left") {
		return isLogical ? (rtl ? "inline-end" : "inline-start") : "left";
	}
	return rendered;
}

/** The position before the first measurement: the requested placement, not yet positioned. */
export function initialPosition(request: PositionerRequest): MeasuredPosition {
	const rendered = physicalSide(request.side, request.rtl);
	return {
		isPositioned: false,
		x: 0,
		y: 0,
		strategy: "absolute",
		side: logicalSide(request.side, rendered, request.rtl),
		physicalSide: rendered,
		align: request.align,
		anchorHidden: false,
		arrow: null,
	};
}

/** The side of a placement. */
export function getSide(placement: string): PhysicalSide {
	return placement.split("-")[0] as PhysicalSide;
}

/** The alignment of a placement; none when it is centred. */
export function getAlignment(placement: string): Alignment | undefined {
	return placement.split("-")[1] as Alignment | undefined;
}

/** The axis a side lies on: a popup above or below its anchor is on `y`. */
export function getSideAxis(side: PhysicalSide): "x" | "y" {
	return side === "top" || side === "bottom" ? "y" : "x";
}

/** The placement for a physical side and an alignment. */
export function toPlacement(side: PhysicalSide, align: Align): Placement {
	return align === "center" ? side : `${side}-${align}`;
}

/** The padding on each side: a number for all four, or the sides given and 0 for the rest. */
export function normalizePadding(padding: Padding): SideDistances {
	if (typeof padding === "number") {
		return { top: padding, right: padding, bottom: padding, left: padding };
	}
	return {
		top: padding.top || 0,
		right: padding.right || 0,
		bottom: padding.bottom || 0,
		left: padding.left || 0,
	};
}

/**
 * The placement to ask for: the requested side and alignment, unless a flipped placement is kept
 * (lazy flipping), whose side, and with `'placement'` its alignment too, wins.
 */
export function requestedPlacement(
	request: PositionerRequest,
	kept: string | null,
	lazyFlip: LazyFlip,
): Placement {
	const side = kept ? getSide(kept) : physicalSide(request.side, request.rtl);
	const keptAlign = kept && lazyFlip === "placement" ? getAlignment(kept) || "center" : null;
	return toPlacement(side, keptAlign ?? request.align);
}

/**
 * Whether a positioned result is kept for the rest of the opening (lazy flipping): when its side
 * differs from the one asked for, and with `'placement'` when its alignment does. Content that
 * resizes the popup then doesn't make it jump back and forth.
 */
export function keepsPlacement(lazyFlip: LazyFlip, requested: string, rendered: string): boolean {
	if (!lazyFlip) {
		return false;
	}
	const sideChanged = getSide(rendered) !== getSide(requested);
	const alignChanged =
		(getAlignment(rendered) || "center") !== (getAlignment(requested) || "center");
	return sideChanged || (lazyFlip === "placement" && alignChanged);
}

/** What a part's offset function is given for one computation. */
export function offsetInput(
	requestedSide: Side,
	placement: string,
	rtl: boolean,
	anchor: Size,
	positioner: Size,
) {
	return {
		side: logicalSide(requestedSide, getSide(placement), rtl),
		align: getAlignment(placement) || ("center" as const),
		anchor: { width: anchor.width, height: anchor.height },
		positioner: { width: positioner.width, height: positioner.height },
	};
}

/** The collision plan for a part's `collisionAvoidance`, alignment and shift overrides. */
export function collisionPlan(
	avoidance: CollisionAvoidance,
	input: { readonly align: Align; readonly sticky: boolean; readonly shiftCrossAxis: boolean },
): CollisionPlan {
	const avoidSide = avoidance.side || "flip";
	const avoidAlign = avoidance.align || "flip";
	const fallbackAxisSide = avoidance.fallbackAxisSide || "end";
	const shiftDisabled = avoidAlign === "none" && avoidSide !== "shift";
	const crossAxisShiftEnabled =
		!shiftDisabled && (input.sticky || input.shiftCrossAxis || avoidSide === "shift");
	return {
		flip:
			avoidSide === "none"
				? null
				: {
						mainAxis: !input.shiftCrossAxis && avoidSide === "flip",
						crossAxis: avoidAlign === "flip" ? "alignment" : false,
						fallbackAxisSide,
					},
		shift: shiftDisabled
			? null
			: {
					mainAxis: avoidAlign !== "none",
					crossAxis: crossAxisShiftEnabled,
					limited: !(input.sticky || input.shiftCrossAxis),
				},
		shiftFirst: avoidSide === "shift" || avoidAlign === "shift" || input.align === "center",
		crossAxisShiftEnabled,
	};
}

const FLIP_BIAS = 1;

/**
 * The collision padding a flip measures with: one pixel more on every side and one more on the
 * side opposite the requested one, so the popup prefers that side. `capRaised` (this computation
 * already sized a capped popup on the tried side) uses the plain padding, or it would flip back.
 */
export function flipPadding(
	padding: SideDistances,
	requestedSide: Side,
	capRaised = false,
): SideDistances {
	if (capRaised) {
		return padding;
	}
	return {
		top: padding.top + FLIP_BIAS + (requestedSide === "bottom" ? FLIP_BIAS : 0),
		right: padding.right + FLIP_BIAS + (requestedSide === "left" ? FLIP_BIAS : 0),
		bottom: padding.bottom + FLIP_BIAS + (requestedSide === "top" ? FLIP_BIAS : 0),
		left: padding.left + FLIP_BIAS + (requestedSide === "right" ? FLIP_BIAS : 0),
	};
}

/** How far a limited shift may move the popup: until half the arrow has left the anchor. */
export function shiftLimitOffset(arrow: Size, side: PhysicalSide, padding: SideDistances): number {
	const vertical = getSideAxis(side) === "y";
	const arrowSize = vertical ? arrow.width : arrow.height;
	const paddingAmount = vertical ? padding.left + padding.right : padding.top + padding.bottom;
	return arrowSize / 2 + paddingAmount / 2;
}

/** A length rounded to the device's pixels. */
export function roundToDevicePixels(value: number, devicePixelRatio: number): number {
	return Math.round(value * devicePixelRatio) / devicePixelRatio;
}

/** A length from `start`, snapped to device pixels at both ends, so it matches what is drawn. */
export function snapLength(start: number, length: number, devicePixelRatio: number): number {
	return (
		(Math.round((start + length) * devicePixelRatio) - Math.round(start * devicePixelRatio)) /
		devicePixelRatio
	);
}

/**
 * Whether the anchor is out of sight: clipped away on some side by `overflow` (how far it
 * overflows its clipping area per side), or a zero-size rectangle at the origin.
 */
export function isAnchorHidden(anchor: Rect, overflow: SideDistances): boolean {
	const { width, height, x, y } = anchor;
	const collapsed = width === 0 && height === 0 && x === 0 && y === 0;
	const clipped =
		overflow.top - height >= 0 ||
		overflow.right - width >= 0 ||
		overflow.bottom - height >= 0 ||
		overflow.left - width >= 0;
	return clipped || collapsed;
}

/** Where the arrow goes so it points at the anchor's centre, within its padding. */
export function placeArrow(input: ArrowInput): ArrowPlacement {
	const { placement, anchor, popup, arrow, padding } = input;
	const alignment = getAlignment(placement);
	const axis = getSideAxis(getSide(placement)) === "y" ? "x" : "y";
	const vertical = axis === "y";
	const length = vertical ? "height" : "width";
	const coordinate = vertical ? input.y : input.x;
	const startPadding = vertical ? padding.top : padding.left;
	const endPadding = vertical ? padding.bottom : padding.right;
	const endDiff = anchor[length] + anchor[axis] - coordinate - popup[length];
	const startDiff = coordinate - anchor[axis];
	const clientSize = input.popupClient[length] || popup[length];
	const centerToAnchor = endDiff / 2 - startDiff / 2;
	// Padding too large to centre the arrow shrinks to keep it centred.
	const largestPossiblePadding = clientSize / 2 - arrow[length] / 2 - 1;
	const minPadding = Math.min(startPadding, largestPossiblePadding);
	const maxPadding = Math.min(endPadding, largestPossiblePadding);
	const min = minPadding;
	const max = clientSize - arrow[length] - maxPadding;
	const center = clientSize / 2 - arrow[length] / 2 + centerToAnchor;
	const offset = Math.min(Math.max(min, center), max);
	// An anchor too small for the arrow's padding offsets the popup itself, once.
	const movesPopup =
		!input.placed &&
		alignment != null &&
		center !== offset &&
		anchor[length] / 2 - (center < min ? minPadding : maxPadding) - arrow[length] / 2 < 0;
	const alignmentOffset = movesPopup ? (center < min ? center - min : center - max) : 0;
	return {
		axis,
		offset,
		centerOffset: center - offset - alignmentOffset,
		movesPopup,
		alignmentOffset,
	};
}

/**
 * Where the popup grows from: an aligned popup without an arrow from its aligned edge, until a
 * shift breaks the alignment; every other one from the arrow, real or virtual.
 */
export function transformOrigin(input: TransformOriginInput): {
	x: OriginOffset;
	y: OriginOffset;
} {
	const side = getSide(input.placement);
	const alignment = getAlignment(input.placement);
	const vertical = getSideAxis(side) === "y";
	let crossOrigin: OriginOffset;
	if (!input.hasArrow && alignment && Math.abs(vertical ? input.shift.x : input.shift.y) <= 1) {
		crossOrigin = { percent: (alignment === "start") === (vertical && input.rtl) ? 100 : 0 };
	} else {
		const arrowOffset = vertical ? input.arrowOffset.x || 0 : input.arrowOffset.y || 0;
		const arrowSize = vertical ? input.arrow.width : input.arrow.height;
		crossOrigin = { px: arrowOffset + arrowSize / 2 };
	}
	let sideOrigin: OriginOffset =
		side === "top" || side === "left"
			? { percent: 100, px: input.sideOffset }
			: { px: -input.sideOffset };
	if (input.crossAxisShiftEnabled && vertical && Math.abs(input.shift.y) > input.sideOffset) {
		sideOrigin = { px: input.anchor.y + input.anchor.height / 2 - input.y };
	}
	return vertical ? { x: crossOrigin, y: sideOrigin } : { x: sideOrigin, y: crossOrigin };
}

/**
 * A position measured from the far edges on the left and top sides, so a popup that changes size
 * grows away from its anchor. `container` is the area the popup is positioned in.
 */
export function measureFromFarEdges(
	side: PhysicalSide,
	position: { readonly x: number; readonly y: number },
	popup: Size,
	container: Size,
): { x: number; y: number; sideX: "left" | "right"; sideY: "top" | "bottom" } {
	return {
		x: side === "left" ? container.width - (position.x + popup.width) : position.x,
		y: side === "top" ? container.height - (position.y + popup.height) : position.y,
		sideX: side === "left" ? "right" : "left",
		sideY: side === "top" ? "bottom" : "top",
	};
}

function sameOrigin(a: OriginOffset | undefined, b: OriginOffset | undefined) {
	return a?.percent === b?.percent && a?.px === b?.px;
}

/** Whether two computed positions render the same. */
export function samePosition(a: MeasuredPosition, b: MeasuredPosition): boolean {
	if (
		a.isPositioned !== b.isPositioned ||
		a.x !== b.x ||
		a.y !== b.y ||
		a.strategy !== b.strategy ||
		a.side !== b.side ||
		a.align !== b.align ||
		a.anchorHidden !== b.anchorHidden ||
		a.arrow?.x !== b.arrow?.x ||
		a.arrow?.y !== b.arrow?.y ||
		a.arrow?.centerOffset !== b.arrow?.centerOffset ||
		a.sides?.sideX !== b.sides?.sideX ||
		a.sides?.sideY !== b.sides?.sideY ||
		a.availableWidth !== b.availableWidth ||
		a.availableHeight !== b.availableHeight ||
		a.anchorWidth !== b.anchorWidth ||
		a.anchorHeight !== b.anchorHeight
	) {
		return false;
	}
	return (
		sameOrigin(a.transformOrigin?.x, b.transformOrigin?.x) &&
		sameOrigin(a.transformOrigin?.y, b.transformOrigin?.y)
	);
}

/**
 * Whether the popup moved to another trigger: the active trigger changed from one element to
 * another while the popup is open. `previous` is the last trigger it was anchored to, kept while
 * it had none.
 */
export function movesToOtherTrigger(
	previous: object | null,
	current: object | null,
	open: boolean,
): boolean {
	return previous !== null && current !== null && current !== previous && open;
}
