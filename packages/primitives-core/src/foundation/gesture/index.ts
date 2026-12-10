// Gesture: swiping a popup away: the per-move math, the release velocity, the scroll edges a swipe may start from, its settled state, and the channel that carries a value changing every frame outside `$state`.
export { FrameChannel, finiteOrZero } from "./gesture-frame-channel.js";
export {
	dampSwipeDelta,
	type GestureSample,
	getDisplacement,
	moveSwipe,
	NO_VELOCITY,
	recordSwipeSample,
	releaseSwipe,
	startSwipe,
	type SwipeAxis,
	type SwipeDirection,
	swipeMovement,
	type SwipeMove,
	type SwipeMoveOptions,
	type SwipeTrack,
	type SwipeTransform,
	type SwipeVelocity,
} from "./gesture-swipe.js";
export { SwipeInteraction } from "./gesture-swipe-interaction.svelte.js";
export {
	getSwipeReleaseVelocity,
	type SwipeReleaseInput,
	type SwipeReleaseVelocity,
	swipeProgress,
	validTimeStamp,
} from "./gesture-swipe-release.js";
export {
	canSwipeFromScrollEdge,
	canSwipeFromScrollEdgeOnMove,
	isAtSwipeStartEdge,
	type ScrollMetrics,
} from "./gesture-swipe-scroll.js";
export {
	advanceSwipeSession,
	anchorSwipeSession,
	beginSwipeSession,
	idleSwipeSession,
	snapBackSwipeSession,
	type SwipeAdvance,
	type SwipeProgressDetails,
	type SwipeProgressTaken,
	type SwipeSession,
	swipeSessionDetails,
	swipeSessionDismissDirection,
	swipeSessionProgress,
	swipeSessionReleaseVelocity,
	type SwipeSize,
	takeSwipeProgress,
} from "./gesture-swipe-session.js";
