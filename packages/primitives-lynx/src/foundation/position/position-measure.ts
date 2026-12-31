import { measuredArrow, type PositionMeasure } from "@sohedra/primitives-core/foundation/position";
// Lynx's measure for core's placement. The anchor and the popup are measured against the screen as each
// placement starts: a pushed box goes stale once an ancestor moves. Sizes come from the boxes Lynx
// pushed; the page above the keyboard is the clipping area.
import { keyboard, systemInfo, type LynxElement } from "@sohedra/svelte-lynx";

import { layout, page } from "../kernel/index.js";
import type { Box, PositionerAnchor } from "./position-types.js";

/** @workaround android-relative-to kind=lynx-bug delete-when="boundingClientRect on Android takes relativeTo without androidEnableTransformProps" */
const ON_SCREEN = { relativeTo: "screen", androidEnableTransformProps: true } as const;

/** Whether a popup is placed against an element, not against a place on the page. */
export const isElementAnchor = (anchor: PositionerAnchor): anchor is LynxElement =>
	"invoke" in anchor;

/** The node's box on the screen now; Lynx answers asynchronously. */
export async function screenBox(node: LynxElement): Promise<Box> {
	const rect = await node.invoke("boundingClientRect", ON_SCREEN);
	return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

/** Where the corner of Lynx's view is on the screen: the phone's app may have a bar over the view. */
async function viewCorner(): Promise<{ x: number; y: number }> {
	if (!page.element) return { x: 0, y: 0 };
	const [onScreen, inView] = await Promise.all([
		screenBox(page.element),
		page.element.invoke("boundingClientRect"),
	]);
	return { x: onScreen.x - inView.left, y: onScreen.y - inView.top };
}

/** A place in Lynx's view, where a touch or the mouse tells of it, on the screen. */
async function placeOnScreen(place: Box): Promise<Box> {
	const corner = await viewCorner();
	return { ...place, x: place.x + corner.x, y: place.y + corner.y };
}

/** The measure of one placement; with `rtl`, a popup's start is its right. */
export function positionMeasure(arrow: LynxElement | null, rtl = false): PositionMeasure {
	// Read once the popup is measured: Lynx may report a new popup's arrow after the popup itself.
	const arrowNow = () => measuredArrow((arrow && layout.get(arrow)) ?? null);
	// Where the page is on the screen, once it is measured.
	let clipping: Box = { x: 0, y: 0, width: page.width, height: page.height };
	// The boxes this placement measured, which a size read answers before the last reported box.
	const measured = new Map<LynxElement, Box>();
	return {
		async getElementRects({ reference, floating }) {
			const target = reference as PositionerAnchor;
			const [anchor, popup, area] = await Promise.all([
				isElementAnchor(target) ? screenBox(target) : placeOnScreen(target),
				screenBox(floating),
				page.element && screenBox(page.element),
			]);
			const whole = area ?? clipping;
			// The keyboard covers the end of the page.
			clipping = { ...whole, height: whole.height - keyboard.current.height };
			if (isElementAnchor(target)) {
				measured.set(target, anchor);
			}
			measured.set(floating, popup);
			return { reference: anchor, floating: { ...popup, x: 0, y: 0 } };
		},
		getDimensions(element: LynxElement) {
			const box = measured.get(element) ?? layout.get(element);
			return { width: box?.width ?? 0, height: box?.height ?? 0 };
		},
		getClippingRect: () => clipping,
		isRTL: () => rtl,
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
		devicePixelRatio: () => systemInfo.pixelRatio,
	};
}
