// Measuring a scroll area's elements and writing the per-frame geometry onto them: what the
// Viewport, the Scrollbar and the thumb drag share.
import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type {
	ScrollAreaMetrics,
	ScrollAreaPart,
	ScrollAreaStore,
	ScrollbarMetrics,
	ScrollGeometry,
	TrackMetrics,
} from "@sohedra/primitives-core/scroll-area";

import {
	isHTMLElement,
	ownerWindow,
	type PlacedStyle,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import {
	ScrollAreaScrollbarCssVariables,
	ScrollAreaViewportCssVariables,
} from "./scroll-area-attributes.js";

type Store = ScrollAreaStore<WebTypes>;

const OVERFLOW_EDGE_VARIABLES = [
	ScrollAreaViewportCssVariables.scrollAreaOverflowXStart,
	ScrollAreaViewportCssVariables.scrollAreaOverflowXEnd,
	ScrollAreaViewportCssVariables.scrollAreaOverflowYStart,
	ScrollAreaViewportCssVariables.scrollAreaOverflowYEnd,
] as const;

/** A scroll area part's element, `null` while it isn't mounted. */
export function partElement(store: Store, part: ScrollAreaPart): HTMLElement | null {
	const element = store.element(part);
	return isHTMLElement(element) ? element : null;
}

/** The scrollbar and thumb of `orientation`. */
export function axisElements(
	store: Store,
	orientation: Orientation,
): { scrollbar: HTMLElement | null; thumb: HTMLElement | null } {
	const vertical = orientation === "vertical";
	return {
		scrollbar: partElement(store, vertical ? "scrollbarY" : "scrollbarX"),
		thumb: partElement(store, vertical ? "thumbY" : "thumbX"),
	};
}

/**
 * An element's padding or margin at both ends of an axis. A horizontal margin counts the start
 * twice (they are likely symmetrical).
 * @workaround safari-margin-inline-end-rtl kind=browser-bug delete-when="Safari reports marginInlineEnd right to left correctly"
 */
function getOffset(element: Element | null, prop: "margin" | "padding", axis: "x" | "y"): number {
	if (!element) {
		return 0;
	}
	const styles = ownerWindow(element).getComputedStyle(element);
	const key = `${prop}${axis === "x" ? "Inline" : "Block"}` as const;
	const start = Number.parseFloat(styles[`${key}Start`]);
	if (axis === "x" && prop === "margin") {
		return start * 2;
	}
	return start + Number.parseFloat(styles[`${key}End`]);
}

function measureScrollbar(element: HTMLElement | null, vertical: boolean): ScrollbarMetrics | null {
	if (!element) {
		return null;
	}
	return {
		crossSize: vertical ? element.offsetWidth : element.offsetHeight,
		trackSize: vertical ? element.offsetHeight : element.offsetWidth,
		padding: getOffset(element, "padding", vertical ? "y" : "x"),
	};
}

/** Everything one geometry pass reads from the scroll area's elements. */
export function measureScrollArea(
	viewport: HTMLElement,
	store: Store,
	rtl: boolean,
): ScrollAreaMetrics {
	const thumbY = partElement(store, "thumbY");
	const thumbX = partElement(store, "thumbX");
	return {
		scrollHeight: viewport.scrollHeight,
		scrollWidth: viewport.scrollWidth,
		clientHeight: viewport.clientHeight,
		clientWidth: viewport.clientWidth,
		scrollTop: viewport.scrollTop,
		scrollLeft: viewport.scrollLeft,
		rtl,
		scrollbarY: measureScrollbar(partElement(store, "scrollbarY"), true),
		scrollbarX: measureScrollbar(partElement(store, "scrollbarX"), false),
		thumbYMargin: thumbY ? getOffset(thumbY, "margin", "y") : null,
		thumbXMargin: thumbX ? getOffset(thumbX, "margin", "x") : null,
	};
}

/**
 * Writes a geometry pass's per-frame values onto the elements: the thumbs' offsets and overscroll
 * sizes, and the viewport's edge distances.
 */
export function applyScrollGeometry(
	viewport: HTMLElement,
	store: Store,
	geometry: ScrollGeometry,
	rtl: boolean,
): void {
	const thumbY = partElement(store, "thumbY");
	const thumbX = partElement(store, "thumbX");
	if (thumbY && geometry.thumbY) {
		const { offset, overscrollSize } = geometry.thumbY;
		// An empty value removes the override: the resting `var(...)` size applies again.
		thumbY.style.setProperty(
			ScrollAreaScrollbarCssVariables.scrollAreaThumbHeight,
			overscrollSize === null ? "" : `${overscrollSize}px`,
		);
		thumbY.style.transform = `translate3d(0,${offset}px,0)`;
	}
	if (thumbX && geometry.thumbX) {
		const { offset, overscrollSize } = geometry.thumbX;
		thumbX.style.setProperty(
			ScrollAreaScrollbarCssVariables.scrollAreaThumbWidth,
			overscrollSize === null ? "" : `${overscrollSize}px`,
		);
		thumbX.style.transform = `translate3d(${rtl ? -offset : offset}px,0,0)`;
	}
	OVERFLOW_EDGE_VARIABLES.forEach((name, index) => {
		viewport.style.setProperty(name, `${geometry.overflowOffsets[index]}px`);
	});
}

/** The track of `orientation` as the drag and press math needs it, `null` without its parts. */
export function measureTrack(store: Store, orientation: Orientation): TrackMetrics | null {
	const viewport = partElement(store, "viewport");
	const { scrollbar, thumb } = axisElements(store, orientation);
	if (!viewport || !scrollbar || !thumb) {
		return null;
	}
	const vertical = orientation === "vertical";
	const axis = vertical ? "y" : "x";
	return {
		trackSize: vertical ? scrollbar.offsetHeight : scrollbar.offsetWidth,
		thumbSize: vertical ? thumb.offsetHeight : thumb.offsetWidth,
		padding: getOffset(scrollbar, "padding", axis),
		margin: getOffset(thumb, "margin", axis),
		scrollableSize: vertical ? viewport.scrollHeight : viewport.scrollWidth,
		viewportSize: vertical ? viewport.clientHeight : viewport.clientWidth,
	};
}

/** Animations in `element` and its subtree, excluding infinite ones (they never finish). */
export function getFiniteSubtreeAnimations(element: Element): Animation[] {
	if (typeof element.getAnimations !== "function") {
		return [];
	}
	return element.getAnimations({ subtree: true }).filter((animation) => {
		const timing = animation.effect?.getTiming();
		return timing?.duration !== Infinity && timing?.iterations !== Infinity;
	});
}

// Page-wide: registering a property is global to the page, so it happens once.
let overflowVariablesRegistered = false;

/**
 * Registers the overflow edge variables as non-inheriting, once per page: it speeds up rendering
 * of deep subtrees (children opt in with `inherit`). Skipped in WebKit, where `inherit` doesn't
 * work on a non-inheriting registered property: there `SCROLL_AREA_CONTENT_STYLE` stops them.
 */
export function registerOverflowEdgeVariables(webkit: boolean): void {
	if (overflowVariablesRegistered || webkit) {
		return;
	}
	if (typeof CSS !== "undefined" && "registerProperty" in CSS) {
		for (const name of OVERFLOW_EDGE_VARIABLES) {
			try {
				CSS.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "0px" });
			} catch {
				// Already registered, by another copy of the library or the page: nothing to do.
			}
		}
	}
	overflowVariablesRegistered = true;
}

/** The class ScrollArea.Content carries, which `SCROLL_AREA_CONTENT_STYLE` selects. */
export const SCROLL_AREA_CONTENT_CLASS_NAME = "sohedra-scroll-area-content";

const SCROLL_AREA_CONTENT_ATTRIBUTE = "data-sohedra-scroll-area-content";

/**
 * In WebKit (the `@supports` query), resets the overflow variables to `initial` on the Content, so
 * a scroll doesn't restyle its whole subtree and `var()` fallbacks apply inside. In a layer, so a
 * page's own `inherit` wins.
 */
export const SCROLL_AREA_CONTENT_STYLE: PlacedStyle = {
	attribute: SCROLL_AREA_CONTENT_ATTRIBUTE,
	css: `@supports (-webkit-backdrop-filter:none){@layer{.${SCROLL_AREA_CONTENT_CLASS_NAME}{${OVERFLOW_EDGE_VARIABLES.map((name) => `${name}:initial`).join(";")}}}}`,
};
