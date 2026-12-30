import type {
	OverflowEdgeThreshold,
	ScrollAreaContentState,
	ScrollAreaRootState,
	ScrollAreaViewportState,
} from "@sohedra/primitives-core/scroll-area";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { ScrollAreaContentState, ScrollAreaRootState, ScrollAreaViewportState };

/**
 * The props of ScrollArea.Root. There is no Scrollbar, Thumb or Corner: Lynx draws a bar of its own in
 * the Viewport, with `scroll-bar-enable` on a phone and `enable-scrollbar` on a desktop.
 */
export interface ScrollAreaRootProps extends SohedraComponentProps<
	LynxElements["view"],
	ScrollAreaRootState
> {
	/**
	 * The distance in pixels that must be passed before an edge counts as overflowing.
	 * Accepts a single number for all edges or an object to configure them individually.
	 * @default 0
	 */
	overflowEdgeThreshold?: OverflowEdgeThreshold | undefined;
}

/**
 * The props of ScrollArea.Viewport. It scrolls down the page, or across it with
 * `scroll-orientation="horizontal"`, and needs a height or a width of its own to scroll in. Its classes
 * say which edges have more behind them, but no CSS variable says how much: Lynx would go through every
 * row in it for each step of a scroll.
 */
export interface ScrollAreaViewportProps extends SohedraComponentProps<
	LynxElements["scroll-view"],
	ScrollAreaViewportState
> {}

/** The props of ScrollArea.Content. */
export interface ScrollAreaContentProps extends SohedraComponentProps<
	LynxElements["view"],
	ScrollAreaContentState
> {}
