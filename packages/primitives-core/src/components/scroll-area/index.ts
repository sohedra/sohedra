// ScrollArea's store, rules and types, as the platforms import them.
export {
	computeScrollGeometry,
	getThumbDragScroll,
	getTrackPressScroll,
	getWheelScroll,
	SCROLL_TIMEOUT,
} from "./scroll-area-rules.js";
export { ScrollAreaStore } from "./scroll-area-store.svelte.js";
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
	ScrollAreaStoreDeps,
	ScrollAreaStoreProps,
	ThumbDragFacts,
} from "./scroll-area-types.js";
