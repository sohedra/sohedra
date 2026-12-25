// One placement of a popup against its anchor: the placement asked for, core's steps run by
// Floating UI's `computePosition` on the platform's measure, and the result shaped into the
// position the parts read.
import { computePosition } from "@floating-ui/core";

import { positionerMiddleware } from "./position-positioner-middleware.js";
import {
	getAlignment,
	getSide,
	logicalSide,
	requestedPlacement,
	roundToDevicePixels,
} from "./position-rules.js";
import type {
	Measured,
	MeasuredPosition,
	Placed,
	Placement,
	PlaceRequest,
	PositionMeasure,
} from "./position-types.js";

/** Places the popup `request` names, reading the layout through `measure`. */
export async function place(request: PlaceRequest, measure: PositionMeasure): Promise<Placed> {
	const measured: Measured = {};
	const requested = requestedPlacement(request, request.kept ?? null, request.lazyFlip ?? false);
	const data = await computePosition(request.anchor, request.floating, {
		placement: requested,
		strategy: request.strategy,
		platform: measure,
		middleware: positionerMiddleware(request, measure, measured),
	});
	const rendered = getSide(data.placement);
	const ratio = measure.devicePixelRatio?.(request.floating) ?? 1;
	const arrow = data.middlewareData.arrow;
	const position: MeasuredPosition = {
		isPositioned: true,
		x: roundToDevicePixels(data.x, ratio),
		y: roundToDevicePixels(data.y, ratio),
		strategy: data.strategy,
		side: logicalSide(request.side, rendered, request.rtl),
		physicalSide: rendered,
		align: getAlignment(data.placement) || "center",
		anchorHidden: Boolean(data.middlewareData.hide?.referenceHidden),
		arrow: arrow ? { x: arrow.x, y: arrow.y, centerOffset: arrow.centerOffset } : null,
		...measured,
		farEdges: data.middlewareData.adaptiveOrigin as MeasuredPosition["farEdges"],
	};
	return { position, requested, rendered: data.placement as Placement };
}
