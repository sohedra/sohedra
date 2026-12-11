// Gesture: swiping a popup away on the web: an element's current transform, the marker that keeps a press from swiping, and the scrollable elements a swipe may start in or must leave alone.
export type { ScrollableOptions, ScrollAxis } from "./gesture-types.js";
export { getElementTransform } from "./gesture-element-transform.js";
export { SWIPE_IGNORE_ATTRIBUTE } from "./gesture-markers.js";
export {
	findScrollableAncestor,
	findScrollableTouchTarget,
	getElementAtPoint,
	getScrollMetrics,
} from "./gesture-scrollable.js";
