// ScrollArea's styling hooks on the web: the data attributes and CSS variables its parts render,
// how the root state maps to them, and the id attribute its viewport and scrollbars carry.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import type { ScrollAreaRootState } from "./scroll-area-types.js";

/** The data attributes every part with the root's state renders. */
const OVERFLOW_ATTRIBUTES = {
	/** Present when the scroll area content is wider than the viewport. */
	hasOverflowX: "data-has-overflow-x",
	/** Present when the scroll area content is taller than the viewport. */
	hasOverflowY: "data-has-overflow-y",
	/** Present when there is overflow on the horizontal start side. */
	overflowXStart: "data-overflow-x-start",
	/** Present when there is overflow on the horizontal end side. */
	overflowXEnd: "data-overflow-x-end",
	/** Present when there is overflow on the vertical start side. */
	overflowYStart: "data-overflow-y-start",
	/** Present when there is overflow on the vertical end side. */
	overflowYEnd: "data-overflow-y-end",
} as const;

/** The data attributes ScrollArea.Root renders. */
export const ScrollAreaRootDataAttributes = {
	/** Present when the user scrolls inside the scroll area. */
	scrolling: "data-scrolling",
	...OVERFLOW_ATTRIBUTES,
} as const;

/** The data attributes ScrollArea.Viewport renders. */
export const ScrollAreaViewportDataAttributes = ScrollAreaRootDataAttributes;

/** The data attributes ScrollArea.Content renders. */
export const ScrollAreaContentDataAttributes = ScrollAreaRootDataAttributes;

/** The data attributes ScrollArea.Scrollbar renders. */
export const ScrollAreaScrollbarDataAttributes = {
	/**
	 * Indicates the orientation of the scrollbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
	/** Present when the pointer is over the scroll area. */
	hovering: "data-hovering",
	/** Present when the user scrolls inside the scroll area. */
	scrolling: "data-scrolling",
	...OVERFLOW_ATTRIBUTES,
} as const;

/** The data attributes ScrollArea.Thumb renders. */
export const ScrollAreaThumbDataAttributes = {
	/**
	 * Indicates the orientation of the scrollbar.
	 * @type {'horizontal' | 'vertical'}
	 */
	orientation: "data-orientation",
	/** Present when the user scrolls inside the scroll area. */
	scrolling: "data-scrolling",
} as const;

/** The CSS variables ScrollArea.Root sets. */
export const ScrollAreaRootCssVariables = {
	/**
	 * The scroll area's corner height.
	 * @type {number}
	 */
	scrollAreaCornerHeight: "--scroll-area-corner-height",
	/**
	 * The scroll area's corner width.
	 * @type {number}
	 */
	scrollAreaCornerWidth: "--scroll-area-corner-width",
} as const;

/** The CSS variables ScrollArea.Viewport sets. */
export const ScrollAreaViewportCssVariables = {
	/**
	 * The distance from the horizontal start edge in pixels.
	 * @type {number}
	 */
	scrollAreaOverflowXStart: "--scroll-area-overflow-x-start",
	/**
	 * The distance from the horizontal end edge in pixels.
	 * @type {number}
	 */
	scrollAreaOverflowXEnd: "--scroll-area-overflow-x-end",
	/**
	 * The distance from the vertical start edge in pixels.
	 * @type {number}
	 */
	scrollAreaOverflowYStart: "--scroll-area-overflow-y-start",
	/**
	 * The distance from the vertical end edge in pixels.
	 * @type {number}
	 */
	scrollAreaOverflowYEnd: "--scroll-area-overflow-y-end",
} as const;

/** The CSS variables ScrollArea.Scrollbar sets. */
export const ScrollAreaScrollbarCssVariables = {
	/**
	 * The scroll area thumb's height.
	 * @type {number}
	 */
	scrollAreaThumbHeight: "--scroll-area-thumb-height",
	/**
	 * The scroll area thumb's width.
	 * @type {number}
	 */
	scrollAreaThumbWidth: "--scroll-area-thumb-width",
} as const;

/** The viewport's and the scrollbars' id, derived from the root's (`<root id>-viewport`). */
export const SCROLL_AREA_ID_ATTRIBUTE = "data-id";

const present = (name: string) => (value: boolean) => (value ? { [name]: "" } : null);

/** Root, Viewport, Content and Scrollbar state → the overflow attributes; the corner renders none. */
export const scrollAreaStateMapping: StateAttributesMapping<ScrollAreaRootState> = {
	hasOverflowX: present(ScrollAreaRootDataAttributes.hasOverflowX),
	hasOverflowY: present(ScrollAreaRootDataAttributes.hasOverflowY),
	overflowXStart: present(ScrollAreaRootDataAttributes.overflowXStart),
	overflowXEnd: present(ScrollAreaRootDataAttributes.overflowXEnd),
	overflowYStart: present(ScrollAreaRootDataAttributes.overflowYStart),
	overflowYEnd: present(ScrollAreaRootDataAttributes.overflowYEnd),
	cornerHidden: () => null,
};
