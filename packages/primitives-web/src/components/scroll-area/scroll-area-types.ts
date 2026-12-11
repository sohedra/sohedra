import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type {
	OverflowEdgeThreshold,
	ScrollAreaContentState,
	ScrollAreaCornerState,
	ScrollAreaRootState,
	ScrollAreaScrollbarState,
	ScrollAreaThumbState,
	ScrollAreaViewportState,
	ScrollAreaStore,
} from "@sohedra/primitives-core/scroll-area";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps, WebTypes } from "../../foundation/kernel/index.js";

export type {
	ScrollAreaContentState,
	ScrollAreaCornerState,
	ScrollAreaRootState,
	ScrollAreaScrollbarState,
	ScrollAreaThumbState,
	ScrollAreaViewportState,
};

type DivProps<State> = SohedraComponentProps<HTMLAttributes<HTMLDivElement>, State, HTMLDivElement>;

/** The props of ScrollArea.Root. */
export interface ScrollAreaRootProps extends DivProps<ScrollAreaRootState> {
	/**
	 * The threshold in pixels that must be passed before the overflow edge attributes are applied.
	 * Accepts a single number for all edges or an object to configure them individually.
	 * @default 0
	 */
	overflowEdgeThreshold?: OverflowEdgeThreshold | undefined;
}

/** The props of ScrollArea.Viewport. */
export interface ScrollAreaViewportProps extends DivProps<ScrollAreaViewportState> {}

/** The props of ScrollArea.Content. */
export interface ScrollAreaContentProps extends DivProps<ScrollAreaContentState> {}

/** The props of ScrollArea.Scrollbar. */
export interface ScrollAreaScrollbarProps extends DivProps<ScrollAreaScrollbarState> {
	/**
	 * Whether the scrollbar controls vertical or horizontal scroll.
	 * @default 'vertical'
	 */
	orientation?: "vertical" | "horizontal" | undefined;
	/**
	 * Whether to keep the HTML element in the DOM when the viewport isn't scrollable.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of ScrollArea.Thumb. */
export interface ScrollAreaThumbProps extends DivProps<ScrollAreaThumbState> {}

/** The props of ScrollArea.Corner. */
export interface ScrollAreaCornerProps extends DivProps<ScrollAreaCornerState> {}

/** What ScrollArea.Content asks of its Viewport. */
export interface ScrollAreaViewportView {
	/** Measures the viewport and places the thumbs again. */
	measure(): void;
}

/** What ScrollArea.Thumb reads of its Scrollbar. */
export interface ScrollAreaScrollbarView {
	/** The axis the scrollbar scrolls. */
	readonly orientation: Orientation;
}

export type Store = ScrollAreaStore<WebTypes>;
