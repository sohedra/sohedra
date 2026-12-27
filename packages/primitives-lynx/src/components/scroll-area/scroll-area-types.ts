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
 * The props of ScrollArea.Root. Lynx draws no bar of its own on a phone, and a finger needs none, so
 * there is no Scrollbar, Thumb or Corner.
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
 * `scroll-orientation="horizontal"`, and needs a height or a width of its own to scroll in.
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
