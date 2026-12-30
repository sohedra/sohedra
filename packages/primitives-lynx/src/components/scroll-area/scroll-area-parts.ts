import ScrollAreaContent from "./scroll-area-content.svelte";
import ScrollAreaRoot from "./scroll-area-root.svelte";
import type {
	ScrollAreaContentProps,
	ScrollAreaContentState,
	ScrollAreaRootProps,
	ScrollAreaRootState,
	ScrollAreaViewportProps,
	ScrollAreaViewportState,
} from "./scroll-area-types.js";
import ScrollAreaViewport from "./scroll-area-viewport.svelte";

/** Groups all parts of the scroll area. Renders a `<view>` element. */
export const Root = ScrollAreaRoot;
export declare namespace Root {
	export type State = ScrollAreaRootState;
	export type Props = ScrollAreaRootProps;
}

/** The actual scrollable container of the scroll area. Renders a `<scroll-view>` element. */
export const Viewport = ScrollAreaViewport;
export declare namespace Viewport {
	export type State = ScrollAreaViewportState;
	export type Props = ScrollAreaViewportProps;
}

/** A container for the content of the scroll area. Renders a `<view>` element. */
export const Content = ScrollAreaContent;
export declare namespace Content {
	export type State = ScrollAreaContentState;
	export type Props = ScrollAreaContentProps;
}
