// The web's measure for core's placement: Floating UI's DOM platform, which also gives an
// unpositioned popup its strategy as the measurement starts, and the DOM reads core's steps ask for.
import { platform, type Middleware, type Platform } from "@floating-ui/dom";
import {
	getSide,
	measureFromFarEdges,
	type PositionMeasure,
} from "@sohedra/primitives-core/foundation/position";

import { ownerDocument, ownerWindow } from "../kernel/index.js";
import { PositionerCssVariables } from "./position-attributes.js";
import type { MeasureOptions } from "./position-types.js";

// An unpositioned popup renders `fixed` at the origin, so Svelte's `autofocus` inside it, which
// focuses a microtask after insertion, can't scroll the page. It is measured with the requested
// strategy, which it takes as the measurement starts: a microtask later than that focus.
const measureWithStrategy: Platform = {
	...platform,
	getElementRects(elements) {
		if (elements.floating.style.position !== elements.strategy) {
			elements.floating.style.position = elements.strategy;
		}
		return platform.getElementRects.call(this, elements);
	},
};

/** The device pixel ratio of the element's window; 1 when it reports none. */
export function getDevicePixelRatio(element: Element): number {
	return ownerWindow(element).devicePixelRatio || 1;
}

/** A length in pixels, as CSS writes it. */
export function toPx(value: number): string {
	return `${value}px`;
}

/** The measure of one placement on the DOM, for the Positioner's current options. */
export function positionMeasure(options: MeasureOptions): PositionMeasure {
	const boundary = options.collisionBoundary;
	// The DOM platform caches clipping ancestors in `_c` for one computation, which its own
	// `computePosition` would set.
	const cache = { _c: new Map() };
	return {
		...measureWithStrategy,
		...cache,
		boundary: boundary === "clipping-ancestors" ? "clippingAncestors" : boundary,
		arrow: {
			box() {
				const arrowElement = options.arrowElement;
				if (!arrowElement) {
					return null;
				}
				const { width, height } = arrowElement.getBoundingClientRect();
				return { width, height };
			},
			inner() {
				const arrowElement = options.arrowElement;
				return arrowElement
					? { width: arrowElement.clientWidth || 0, height: arrowElement.clientHeight || 0 }
					: null;
			},
			// Without an Arrow part an empty element is measured.
			async measure(state, place) {
				const realElement = options.arrowElement;
				const element = realElement || ownerDocument(state.elements.floating).createElement("div");
				const positionerElement: HTMLElement = state.elements.floating;
				const size = await state.platform.getDimensions(element);
				return place({
					present: realElement != null,
					size,
					popupClient: {
						width: positionerElement.clientWidth,
						height: positionerElement.clientHeight,
					},
				});
			},
		},
		anchorOverflow: async (state, next) =>
			next(await state.platform.detectOverflow(state, { elementContext: "reference" })),
		devicePixelRatio: (floating) => getDevicePixelRatio(floating as Element),
		sized({ elements, availableWidth, availableHeight }) {
			// Set right away too, so the rest of this computation (a flip after a capped height)
			// measures the constrained popup.
			const positionerElement: HTMLElement = elements.floating;
			positionerElement.style.setProperty(
				PositionerCssVariables.availableWidth,
				toPx(availableWidth),
			);
			positionerElement.style.setProperty(
				PositionerCssVariables.availableHeight,
				toPx(availableHeight),
			);
		},
		// A style read, so it is read only when the transform origin asks.
		popupRtl: (state) =>
			(state.platform.isRTL?.(state.elements.floating) as boolean | undefined) === true,
		first: options.inline,
		last: options.adaptiveOrigin ? adaptiveOriginMiddleware : null,
	};
}

// With a transition on the positioner, places it from the right and bottom edges on the left and
// top sides, so a size change grows away from the anchor.
const adaptiveOriginMiddleware: Middleware = {
	name: "adaptiveOrigin",
	async fn(state) {
		const { x: rawX, y: rawY, rects, elements, platform, strategy, placement } = state;
		const positionerElement = elements.floating;
		const win = ownerWindow(positionerElement);
		const duration = win.getComputedStyle(positionerElement).transitionDuration;
		if (duration === "0s" || duration === "") {
			return { x: rawX, y: rawY, data: { sideX: "left", sideY: "top" } };
		}
		const offsetParent = await platform.getOffsetParent?.(positionerElement);
		let container = { width: 0, height: 0 };
		if (strategy === "fixed" && win.visualViewport) {
			container = { width: win.visualViewport.width, height: win.visualViewport.height };
		} else if (offsetParent === win) {
			const doc = ownerDocument(positionerElement);
			container = {
				width: doc.documentElement.clientWidth,
				height: doc.documentElement.clientHeight,
			};
		} else if (await platform.isElement?.(offsetParent)) {
			container = await platform.getDimensions(offsetParent as Element);
		}
		const { x, y, sideX, sideY } = measureFromFarEdges(
			getSide(placement),
			{ x: rawX, y: rawY },
			rects.floating,
			container,
		);
		return { x, y, data: { sideX, sideY } };
	},
};
