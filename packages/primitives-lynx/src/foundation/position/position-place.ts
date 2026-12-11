// One placement of a popup against its anchor, with core's steps and Floating UI's core. Its layer
// is laid against the screen, so the anchor and the popup are measured against the screen: a pushed
// box goes stale once an ancestor moves. The arrow's size is the box Lynx last pushed.
import {
	computePosition,
	type Placement,
	type Platform as FloatingPlatform,
	type Rect,
} from "@floating-ui/core";
import type { LynxNode } from "@sohedra/lynx/elements";
import {
	getAlignment,
	getSide,
	logicalSide,
	positionerMiddleware,
	roundToDevicePixels,
	type Measured,
	type MeasuredPosition,
} from "@sohedra/primitives-core/foundation/position";

import { layout, page } from "../kernel/index.js";
import type { PlacementRequest } from "./position-types.js";

function box(node: LynxNode): Rect | null {
	const rect = layout.get(node);
	return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
}

/** The anchor's box on the screen now, or `null` when Lynx can't measure it. */
async function screenBox(node: LynxNode): Promise<Rect | null> {
	try {
		const rect = await node.invoke("boundingClientRect", { relativeTo: "screen" });
		return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
	} catch {
		return null;
	}
}

/** Places the popup, or answers `null` while a box it needs hasn't been reported. */
export async function place(request: PlacementRequest): Promise<MeasuredPosition | null> {
	const anchor = await screenBox(request.anchor);
	const floating = await screenBox(request.floating);
	if (!anchor || !floating) {
		return null;
	}
	const arrowRect = request.arrow ? box(request.arrow) : null;
	const arrowSize = arrowRect ? { width: arrowRect.width, height: arrowRect.height } : null;
	const platform: FloatingPlatform = {
		getElementRects: () => ({ reference: anchor, floating: { ...floating, x: 0, y: 0 } }),
		getDimensions: (element) => {
			const rect = box(element);
			return { width: rect?.width ?? 0, height: rect?.height ?? 0 };
		},
		getClippingRect: () => ({ x: 0, y: 0, width: page.width, height: page.height }),
	};
	const measured: Measured = {};
	const middleware = positionerMiddleware(
		{
			side: request.side,
			align: request.align,
			rtl: false,
			sideOffset: 8,
			alignOffset: 0,
			sticky: false,
			arrowPadding: 5,
			collisionPadding: 5,
			collisionAvoidance: {},
		},
		{
			arrow: {
				box: () => arrowSize,
				inner: () => arrowSize,
				measure: (state, next) =>
					next({
						present: arrowSize !== null,
						size: arrowSize ?? { width: 0, height: 0 },
						popupClient: state.rects.floating,
					}),
			},
			anchorOverflow: (_state, next) => next({ top: 0, right: 0, bottom: 0, left: 0 }),
			devicePixelRatio: () => 1,
			popupRtl: () => false,
		},
		measured,
	);
	const placement: Placement =
		request.align === "center" ? request.side : `${request.side}-${request.align}`;
	const data = await computePosition(request.anchor, request.floating, {
		placement,
		strategy: "absolute",
		platform,
		middleware,
	});
	const rendered = getSide(data.placement);
	const arrow = data.middlewareData.arrow;
	return {
		isPositioned: true,
		x: roundToDevicePixels(data.x, 1),
		y: roundToDevicePixels(data.y, 1),
		strategy: "absolute",
		side: logicalSide(request.side, rendered, false),
		physicalSide: rendered,
		align: getAlignment(data.placement) || "center",
		anchorHidden: false,
		arrow: arrow ? { x: arrow.x, y: arrow.y, centerOffset: arrow.centerOffset } : null,
		...measured,
	};
}
