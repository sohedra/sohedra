import ScrollAreaContent from "./scroll-area-content.svelte";
import ScrollAreaCorner from "./scroll-area-corner.svelte";
import ScrollAreaRoot from "./scroll-area-root.svelte";
import ScrollAreaScrollbar from "./scroll-area-scrollbar.svelte";
import ScrollAreaThumb from "./scroll-area-thumb.svelte";
import type {
	ScrollAreaContentProps,
	ScrollAreaContentState,
	ScrollAreaCornerProps,
	ScrollAreaCornerState,
	ScrollAreaRootProps,
	ScrollAreaRootState,
	ScrollAreaScrollbarProps,
	ScrollAreaScrollbarState,
	ScrollAreaThumbProps,
	ScrollAreaThumbState,
	ScrollAreaViewportProps,
	ScrollAreaViewportState,
} from "./scroll-area-types.js";
import ScrollAreaViewport from "./scroll-area-viewport.svelte";

/** Groups all parts of the scroll area. Renders a `<div>` element. */
export const Root = ScrollAreaRoot;
export declare namespace Root {
	export type State = ScrollAreaRootState;
	export type Props = ScrollAreaRootProps;
}

/** The actual scrollable container of the scroll area. Renders a `<div>` element. */
export const Viewport = ScrollAreaViewport;
export declare namespace Viewport {
	export type State = ScrollAreaViewportState;
	export type Props = ScrollAreaViewportProps;
}

/** A container for the content of the scroll area. Renders a `<div>` element. */
export const Content = ScrollAreaContent;
export declare namespace Content {
	export type State = ScrollAreaContentState;
	export type Props = ScrollAreaContentProps;
}

/** A vertical or horizontal scrollbar for the scroll area. Renders a `<div>` element. */
export const Scrollbar = ScrollAreaScrollbar;
export declare namespace Scrollbar {
	export type State = ScrollAreaScrollbarState;
	export type Props = ScrollAreaScrollbarProps;
}

/**
 * The draggable part of the scrollbar that indicates the current scroll position. Renders a
 * `<div>` element.
 */
export const Thumb = ScrollAreaThumb;
export declare namespace Thumb {
	export type State = ScrollAreaThumbState;
	export type Props = ScrollAreaThumbProps;
}

/**
 * A small rectangular area that appears at the intersection of horizontal and vertical
 * scrollbars. Renders a `<div>` element.
 */
export const Corner = ScrollAreaCorner;
export declare namespace Corner {
	export type State = ScrollAreaCornerState;
	export type Props = ScrollAreaCornerProps;
}
