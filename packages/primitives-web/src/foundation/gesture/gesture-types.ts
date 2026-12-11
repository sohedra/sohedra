/** The axis a scroll container scrolls along. */
export type ScrollAxis = "horizontal" | "vertical";

/** How a scroll container is found. */
export interface ScrollableOptions {
	/** Whether a container that would scroll once space is added counts, if it has a size. */
	readonly allowOverflowIntent?: boolean | undefined;
}
