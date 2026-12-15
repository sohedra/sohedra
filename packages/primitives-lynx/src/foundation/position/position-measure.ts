// Lynx's measure for core's placement. The popup's layer lies against the screen, so the anchor and
// the popup are measured against the screen as each placement starts: a pushed box goes stale once
// an ancestor moves. Sizes come from the boxes Lynx pushed; the page is the clipping area.
import type { LynxNode } from "@sohedra/lynx/elements";
import { systemInfo } from "@sohedra/lynx/host";
import { measuredArrow, type PositionMeasure } from "@sohedra/primitives-core/foundation/position";

import { layout, page } from "../kernel/index.js";
import type { Box } from "./position-types.js";

/** The node's box on the screen now; Lynx answers asynchronously. */
async function screenBox(node: LynxNode): Promise<Box> {
	const rect = await node.invoke("boundingClientRect", { relativeTo: "screen" });
	return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

/** The measure of one placement. */
export function positionMeasure(arrow: LynxNode | null): PositionMeasure {
	// Read once the popup is measured: Lynx may report a new popup's arrow after the popup itself.
	const arrowNow = () => measuredArrow((arrow && layout.get(arrow)) ?? null);
	const clipping: Box = { x: 0, y: 0, width: page.width, height: page.height };
	// The boxes this placement measured, which a size read answers before the last reported box.
	const measured = new Map<LynxNode, Box>();
	return {
		async getElementRects({ reference, floating }) {
			const [anchor, popup] = await Promise.all([screenBox(reference), screenBox(floating)]);
			measured.set(reference, anchor).set(floating, popup);
			return { reference: anchor, floating: { ...popup, x: 0, y: 0 } };
		},
		getDimensions(element: LynxNode) {
			const box = measured.get(element) ?? layout.get(element);
			return { width: box?.width ?? 0, height: box?.height ?? 0 };
		},
		getClippingRect: () => clipping,
		arrow: {
			box: () => arrowNow().box(),
			inner: () => arrowNow().inner(),
			measure: (state, place) => arrowNow().measure(state, place),
		},
		// How far the anchor reaches past the page's edges: it counts as hidden past the page only, as
		// a scroll-view inside the page doesn't clip it here.
		anchorOverflow: (state, next) => {
			const anchor = state.rects.reference;
			return next({
				top: clipping.y - anchor.y,
				right: anchor.x + anchor.width - (clipping.x + clipping.width),
				bottom: anchor.y + anchor.height - (clipping.y + clipping.height),
				left: clipping.x - anchor.x,
			});
		},
		devicePixelRatio: () => systemInfo.current.pixelRatio,
	};
}
