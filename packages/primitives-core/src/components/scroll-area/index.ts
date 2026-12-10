// ScrollArea's store, rules and types, as the platforms import them.
export {
	computeScrollGeometry,
	getThumbDragScroll,
	getTrackPressScroll,
	getWheelScroll,
	SCROLL_TIMEOUT,
} from "./scroll-area-rules.js";
export {
	ScrollAreaStore,
	type ScrollAreaStoreDeps,
	type ScrollAreaStoreProps,
	type ThumbDragInput,
} from "./scroll-area-store.svelte.js";
export type {
	EdgeThresholds,
	OverflowEdges,
	OverflowEdgeThreshold,
	ScrollAreaContentState,
	ScrollAreaCornerState,
	ScrollAreaHidden,
	ScrollAreaMetrics,
	ScrollAreaPart,
	ScrollAreaRootState,
	ScrollAreaScrollbarState,
	ScrollAreaThumbState,
	ScrollAreaViewportState,
	ScrollbarMetrics,
	ScrollGeometry,
	ThumbDrag,
	ThumbPlacement,
	TrackMetrics,
} from "./scroll-area-types.js";
