// The steps of one positioning computation, in order: offset, flip and shift as the collision
// plan says, size, the arrow, the transform origin and anchor hiding, on Floating UI's core. A
// platform runs them with its own `computePosition` and may add steps; findings land in `measured`.

import {
	flip,
	limitShift,
	type Middleware,
	type MiddlewareState,
	offset,
	shift,
	size,
} from "@floating-ui/core";

import {
	collisionPlan,
	flipPadding,
	getSide,
	isAnchorHidden,
	normalizePadding,
	offsetInput,
	placeArrow,
	shiftLimitOffset,
	snapLength,
	transformOrigin,
} from "./position-rules.js";
import type {
	PositionerMiddlewareOptions,
	PositionerArrow,
	PlatformPositioning,
	Measured,
	Size,
} from "./position-types.js";

const NO_SIZE: Size = { width: 0, height: 0 };

/**
 * An Arrow measured once before the computation, on a platform that measures outer boxes only:
 * the same size at every point, and the popup's inner size taken to be its outer size.
 */
export function measuredArrow(arrow: Size | null): PositionerArrow {
	return {
		box: () => arrow,
		inner: () => arrow,
		measure: (state, place) =>
			place({ present: arrow != null, size: arrow ?? NO_SIZE, popupClient: state.rects.floating }),
	};
}

/** The steps of one computation, in the order they run. */
export function positionerMiddleware(
	options: PositionerMiddlewareOptions,
	platform: PlatformPositioning,
	measured: Measured,
): Middleware[] {
	const { sideOffset, alignOffset, arrowPadding } = options;
	const padding = normalizePadding(options.collisionPadding);
	const boundary = platform.boundary;
	const arrow = platform.arrow;
	const plan = collisionPlan(options.collisionAvoidance, {
		align: options.align,
		sticky: options.sticky,
		shiftCrossAxis: options.shift?.crossAxis ?? false,
	});
	const offsets = (state: MiddlewareState) =>
		offsetInput(
			options.side,
			state.placement,
			options.rtl,
			state.rects.reference,
			state.rects.floating,
		);
	const resolvedSideOffset = (state: MiddlewareState) =>
		typeof sideOffset === "function" ? sideOffset(offsets(state)) : sideOffset;

	// Whether the size step has run in this computation. It runs after the flip, and when it lets
	// a capped popup grow the computation starts over, so the flip then measures the popup it sized.
	let sized = false;
	const flipOptions = plan.flip;
	const flipStep = flipOptions
		? flip(() => ({
				boundary,
				padding: flipPadding(padding, options.side, sized, platform.flipBias),
				mainAxis: flipOptions.mainAxis,
				crossAxis: flipOptions.crossAxis,
				fallbackAxisSideDirection: flipOptions.fallbackAxisSide,
			}))
		: null;
	const shiftStep = plan.shift
		? shift({
				boundary,
				padding,
				// The layout viewport by default, so pinch-zooming doesn't shift the popup around.
				rootBoundary: options.shift?.rootBoundary,
				mainAxis: plan.shift.mainAxis,
				crossAxis: plan.shift.crossAxis,
				// A limited shift stops before the arrow leaves the anchor.
				limiter: plan.shift.limited
					? limitShift((state) => {
							const box = arrow.box();
							return box
								? { offset: shiftLimitOffset(box, getSide(state.placement), padding) }
								: {};
						})
					: undefined,
			})
		: null;

	const steps: (Middleware | null | undefined)[] = [
		platform.first,
		offset((state) => {
			// One input for both, the side's offset asked first.
			const data = offsets(state);
			const sideAxis = typeof sideOffset === "function" ? sideOffset(data) : sideOffset;
			const alignAxis = typeof alignOffset === "function" ? alignOffset(data) : alignOffset;
			return { mainAxis: sideAxis, crossAxis: alignAxis, alignmentAxis: alignAxis };
		}),
		// The library's advice on combining the two: a shift first keeps a centred popup centred.
		...(plan.shiftFirst ? [shiftStep, flipStep] : [flipStep, shiftStep]),
		size({
			boundary,
			padding,
			apply(state) {
				sized = true;
				measured.availableWidth = state.availableWidth;
				measured.availableHeight = state.availableHeight;
				// Snapped to device pixels, so the popup's width matches the anchor's.
				const ratio = platform.devicePixelRatio?.(state.elements.floating);
				const { x, y, width, height } = state.rects.reference;
				measured.anchorWidth = ratio ? snapLength(x, width, ratio) : width;
				measured.anchorHeight = ratio ? snapLength(y, height, ratio) : height;
				platform.sized?.(state);
			},
		}),
		{
			// Places the arrow so it points at the anchor's centre.
			name: "arrow",
			fn: (state) =>
				arrow.measure(state, (measure) => {
					const { x, y, placement, rects, middlewareData } = state;
					const placed = placeArrow({
						placement,
						x,
						y,
						anchor: rects.reference,
						popup: rects.floating,
						popupClient: measure.popupClient,
						arrow: measure.size,
						padding: normalizePadding(measure.present ? arrowPadding : 0),
						placed: Boolean(middlewareData.arrow),
					});
					return {
						[placed.axis]: (placed.axis === "x" ? x : y) + placed.alignmentOffset,
						data: {
							[placed.axis]: placed.offset,
							centerOffset: placed.centerOffset,
							...(placed.movesPopup && { alignmentOffset: placed.alignmentOffset }),
						},
						reset: placed.movesPopup,
					};
				}),
		},
		{
			name: "transformOrigin",
			fn(state) {
				const { middlewareData } = state;
				const inner = arrow.inner();
				measured.transformOrigin = transformOrigin({
					placement: state.placement,
					hasArrow: inner != null,
					arrow: inner ?? NO_SIZE,
					arrowOffset: { x: middlewareData.arrow?.x, y: middlewareData.arrow?.y },
					shift: { x: middlewareData.shift?.x || 0, y: middlewareData.shift?.y || 0 },
					get rtl() {
						return platform.popupRtl ? platform.popupRtl(state) : options.rtl;
					},
					sideOffset: resolvedSideOffset(state),
					crossAxisShiftEnabled: plan.crossAxisShiftEnabled,
					anchor: state.rects.reference,
					y: state.y,
				});
				return {};
			},
		},
		{
			// The anchor is hidden when it is clipped away, and also when it is a zero-size rectangle
			// at the origin.
			name: "hide",
			fn: (state) =>
				platform.anchorOverflow(state, (overflow) => {
					const hidden = isAnchorHidden(state.rects.reference, overflow);
					measured.anchorHidden = hidden;
					return { data: { referenceHidden: hidden } };
				}),
		},
		platform.last,
	];
	return steps.filter((step): step is Middleware => step != null);
}
