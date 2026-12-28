// The terminal's measure for core's placement, in cells. The popup's layer lies at the renderer's
// root, so the anchor and the popup are read where they are on the screen, and the screen is the
// area they are kept in.
import type { CliRenderer, Renderable } from "@opentui/core";
import { measuredArrow, type PositionMeasure } from "@sohedra/primitives-core/foundation/position";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { Box, PositionerAnchor } from "./position-types.js";

/** Where `element`'s box is on the screen, in cells: none before it is drawn. */
function screenBox(element: OpenTUIElement): Box {
	// Boundary: the anchor and the popup are boxes, whose renderables have a place once laid out.
	const box = element.renderable as Renderable | null;
	return box
		? { x: box.x, y: box.y, width: box.width, height: box.height }
		: { x: 0, y: 0, width: 0, height: 0 };
}

/** Where a popup's anchor is on the screen. */
const anchorBox = (anchor: PositionerAnchor): Box =>
	"cursorBox" in anchor ? anchor.cursorBox : screenBox(anchor);

/**
 * The measure of one placement on `renderer`'s screen, with the popup's `arrow`, if it has one. `rtl`:
 * whether the app reads right to left.
 */
export function positionMeasure(
	renderer: CliRenderer,
	arrow: OpenTUIElement | null,
	rtl: boolean,
): PositionMeasure {
	const screen: Box = { x: 0, y: 0, width: renderer.width, height: renderer.height };
	return {
		getElementRects: ({ reference, floating }) => ({
			reference: anchorBox(reference as PositionerAnchor),
			floating: { ...screenBox(floating as OpenTUIElement), x: 0, y: 0 },
		}),
		getDimensions(element) {
			const { width, height } = screenBox(element as OpenTUIElement);
			return { width, height };
		},
		getClippingRect: () => screen,
		// Swaps `start` and `end` above and below the anchor.
		isRTL: () => rtl,
		// Cells are whole: a popup that just fits, fits.
		flipBias: 0,
		arrow: measuredArrow(arrow && screenBox(arrow)),
		anchorOverflow: (state, next) => {
			const anchor = state.rects.reference;
			return next({
				top: screen.y - anchor.y,
				right: anchor.x + anchor.width - (screen.x + screen.width),
				bottom: anchor.y + anchor.height - (screen.y + screen.height),
				left: screen.x - anchor.x,
			});
		},
	};
}
