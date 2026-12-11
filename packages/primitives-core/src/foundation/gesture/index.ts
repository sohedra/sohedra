// Gesture: swiping a popup away: the per-move math, the release velocity, the scroll edges a swipe may start from, its settled state, and the channel that carries a value changing every frame outside `$state`.
export type {
	GestureSample,
	SwipeAxis,
	SwipeDirection,
	SwipeMove,
	SwipeMoveOptions,
	SwipeTrack,
	SwipeTransform,
	SwipeVelocity,
	SwipeReleaseInput,
	SwipeReleaseVelocity,
	ScrollMetrics,
	SwipeAdvance,
	SwipeProgressDetails,
	SwipeProgressTaken,
	SwipeSession,
	SwipeSize,
} from "./gesture-types.js";
export { FrameChannel, finiteOrZero } from "./gesture-frame-channel.js";
export {
	dampSwipeDelta,
	getDisplacement,
	moveSwipe,
	NO_VELOCITY,
	recordSwipeSample,
	releaseSwipe,
	startSwipe,
	swipeMovement,
} from "./gesture-swipe.js";
export { SwipeDismissal } from "./gesture-swipe-dismissal.svelte.js";
export { getSwipeReleaseVelocity, swipeProgress, validTimeStamp } from "./gesture-swipe-release.js";
export {
	canSwipeFromScrollEdge,
	canSwipeFromScrollEdgeOnMove,
	isAtSwipeStartEdge,
} from "./gesture-swipe-scroll.js";
export {
	advanceSwipeSession,
	anchorSwipeSession,
	beginSwipeSession,
	idleSwipeSession,
	snapBackSwipeSession,
	swipeSessionDetails,
	swipeSessionDismissDirection,
	swipeSessionProgress,
	swipeSessionReleaseVelocity,
	takeSwipeProgress,
} from "./gesture-swipe-session.js";
