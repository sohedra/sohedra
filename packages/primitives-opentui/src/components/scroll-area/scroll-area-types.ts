import type {
	OverflowEdgeThreshold,
	ScrollAreaContentState,
	ScrollAreaRootState,
	ScrollAreaViewportState,
} from "@sohedra/primitives-core/scroll-area";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { ScrollAreaContentState, ScrollAreaRootState, ScrollAreaViewportState };

/**
 * The props of ScrollArea.Root. The scrollbox draws and drags its own bars, so there is no
 * Scrollbar, Thumb or Corner: style them on the Viewport (`scrollbarOptions`).
 */
export interface ScrollAreaRootProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	ScrollAreaRootState
> {
	/**
	 * The distance in cells that must be passed before an edge counts as overflowing.
	 * Accepts a single number for all edges or an object to configure them individually.
	 * @default 0
	 */
	overflowEdgeThreshold?: OverflowEdgeThreshold | undefined;
}

/**
 * The props of ScrollArea.Viewport. It is a stop for Tab only while something in it
 * overflows. Pad it with its own `padding`: OpenTUI doesn't tell the one in `viewportOptions`, which
 * isn't counted in what overflows.
 */
export interface ScrollAreaViewportProps extends SohedraComponentProps<
	Omit<OpenTUIElements["scrollbox"], "focusable">,
	ScrollAreaViewportState
> {}

/** The props of ScrollArea.Content. */
export interface ScrollAreaContentProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	ScrollAreaContentState
> {}
