// ScrollArea's own decisions: the per-frame geometry of one measurement, and where a thumb drag, a
// press on the track or a wheel over a scrollbar scrolls to. Plain values in, plain values out,
// run on every scroll, resize and drag move; only the settled results go through the store.
import { clamp } from "../../foundation/number/index.js";
import type {
	EdgeThresholds,
	ScrollAreaHidden,
	OverflowEdgeThreshold,
	ScrollAreaMetrics,
	ScrollGeometry,
	Size,
	ThumbPlacement,
	TrackMetrics,
} from "./scroll-area-types.js";

/** How long `scrolling` stays on after the last scroll, in milliseconds. */
export const SCROLL_TIMEOUT = 500;
/** The smallest a thumb gets, in pixels. */
const MIN_THUMB_SIZE = 16;
/** A scroll offset this close to an edge counts as at the edge. */
const SCROLL_EDGE_TOLERANCE_PX = 1;

/** One non-negative threshold per edge, from a number for all of them or a partial object. */
export function normalizeOverflowEdgeThreshold(
	threshold: OverflowEdgeThreshold | undefined,
): EdgeThresholds {
	const thresholds =
		typeof threshold === "number"
			? { xStart: threshold, xEnd: threshold, yStart: threshold, yEnd: threshold }
			: threshold;
	return {
		xStart: Math.max(0, thresholds?.xStart || 0),
		xEnd: Math.max(0, thresholds?.xEnd || 0),
		yStart: Math.max(0, thresholds?.yStart || 0),
		yEnd: Math.max(0, thresholds?.yEnd || 0),
	};
}

/**
 * A scroll offset clamped to `[0, max]`, snapped to an edge within a pixel of it (fractional
 * scroll positions on zoomed or high-density screens never quite reach the end).
 */
export function normalizeScrollOffset(value: number, max: number): number {
	if (max <= 0) {
		return 0;
	}
	const clamped = clamp(value, 0, max);
	const startDistance = clamped;
	const endDistance = max - clamped;
	const withinStart = startDistance <= SCROLL_EDGE_TOLERANCE_PX;
	const withinEnd = endDistance <= SCROLL_EDGE_TOLERANCE_PX;
	if (withinStart && withinEnd) {
		return startDistance <= endDistance ? 0 : max;
	}
	if (withinStart) {
		return 0;
	}
	if (withinEnd) {
		return max;
	}
	return clamped;
}

/** Which axes have nothing to scroll. */
function getHiddenAxes(
	metrics: Pick<ScrollAreaMetrics, "clientHeight" | "clientWidth" | "scrollHeight" | "scrollWidth">,
): ScrollAreaHidden {
	const y = metrics.clientHeight >= metrics.scrollHeight;
	const x = metrics.clientWidth >= metrics.scrollWidth;
	return { y, x, corner: y || x };
}

/**
 * A thumb's offset along its track. While the viewport overscrolls (a rubber band) the thumb
 * shrinks against the pinned edge, damped by `content / (content + overscroll)` as native
 * scrollbars do.
 */
function placeThumb(
	scrollFromStart: number,
	maxScroll: number,
	content: number,
	size: number,
	maxThumbOffset: number,
): ThumbPlacement {
	const clamped = clamp(scrollFromStart, 0, maxScroll);
	const overscroll = scrollFromStart - clamped;
	const nextSize = Math.max(MIN_THUMB_SIZE, (size * content) / (content + Math.abs(overscroll)));
	const offset = maxScroll ? (clamped / maxScroll) * maxThumbOffset : 0;
	return {
		offset: offset + (overscroll > 0 ? size - nextSize : 0),
		overscrollSize: overscroll ? nextSize : null,
	};
}

/**
 * The scroll area's geometry from one measurement: which scrollbars show, the thumb sizes and
 * placements, the corner size, and how far the content overflows each edge. `null` while the
 * viewport has no size. `cornerSize` is the corner's current size: until it has one, the
 * scrollbars' lengths still include it.
 */
export function computeScrollGeometry(
	metrics: ScrollAreaMetrics,
	thresholds: EdgeThresholds,
	cornerSize: Size,
): ScrollGeometry | null {
	const { scrollHeight, scrollWidth, clientHeight, clientWidth, scrollTop, scrollLeft, rtl } =
		metrics;
	if (scrollHeight === 0 || scrollWidth === 0) {
		return null;
	}

	const hidden = getHiddenAxes(metrics);
	const ratioX = clientWidth / scrollWidth;
	const ratioY = clientHeight / scrollHeight;
	const maxScrollLeft = Math.max(0, scrollWidth - clientWidth);
	const maxScrollTop = Math.max(0, scrollHeight - clientHeight);

	let scrollLeftFromStart = 0;
	let scrollLeftFromEnd = 0;
	if (!hidden.x) {
		scrollLeftFromStart = normalizeScrollOffset(rtl ? -scrollLeft : scrollLeft, maxScrollLeft);
		scrollLeftFromEnd = maxScrollLeft - scrollLeftFromStart;
	}
	const scrollTopFromStart = hidden.y ? 0 : normalizeScrollOffset(scrollTop, maxScrollTop);
	const scrollTopFromEnd = hidden.y ? 0 : maxScrollTop - scrollTopFromStart;
	const nextWidth = hidden.x ? 0 : clientWidth;
	const nextHeight = hidden.y ? 0 : clientHeight;

	const { scrollbarX, scrollbarY } = metrics;
	let cornerWidth = 0;
	let cornerHeight = 0;
	if (!hidden.x && !hidden.y) {
		cornerWidth = scrollbarY?.crossSize || 0;
		cornerHeight = scrollbarX?.crossSize || 0;
	}

	// Once the corner has a size, the layout already leaves room for it.
	const cornerNotYetSized = cornerSize.width === 0 && cornerSize.height === 0;
	const cornerWidthOffset = cornerNotYetSized ? cornerWidth : 0;
	const cornerHeightOffset = cornerNotYetSized ? cornerHeight : 0;

	const scrollbarXOffset = scrollbarX?.padding ?? 0;
	const scrollbarYOffset = scrollbarY?.padding ?? 0;
	const thumbXOffset = metrics.thumbXMargin ?? 0;
	const thumbYOffset = metrics.thumbYMargin ?? 0;

	const idealWidth = nextWidth - scrollbarXOffset - thumbXOffset;
	const idealHeight = nextHeight - scrollbarYOffset - thumbYOffset;
	const maxWidth = scrollbarX
		? Math.min(scrollbarX.trackSize - cornerWidthOffset, idealWidth)
		: idealWidth;
	const maxHeight = scrollbarY
		? Math.min(scrollbarY.trackSize - cornerHeightOffset, idealHeight)
		: idealHeight;

	const thumbWidth = Math.max(MIN_THUMB_SIZE, maxWidth * ratioX);
	const thumbHeight = Math.max(MIN_THUMB_SIZE, maxHeight * ratioY);

	const thumbY =
		scrollbarY && metrics.thumbYMargin !== null
			? placeThumb(
					scrollTop,
					maxScrollTop,
					scrollHeight,
					thumbHeight,
					scrollbarY.trackSize - thumbHeight - scrollbarYOffset - thumbYOffset,
				)
			: null;
	// Right to left scrolls from 0 down to `-maxScrollLeft`: measured from the inline start, so the
	// offset is the same in both directions (the platform flips it back).
	const thumbX =
		scrollbarX && metrics.thumbXMargin !== null
			? placeThumb(
					rtl ? -scrollLeft : scrollLeft,
					maxScrollLeft,
					scrollWidth,
					thumbWidth,
					scrollbarX.trackSize - thumbWidth - scrollbarXOffset - thumbXOffset,
				)
			: null;

	return {
		hidden,
		thumbSize: { width: thumbWidth, height: thumbHeight },
		cornerSize: { width: cornerWidth, height: cornerHeight },
		overflowEdges: {
			xStart: !hidden.x && scrollLeftFromStart > thresholds.xStart,
			xEnd: !hidden.x && scrollLeftFromEnd > thresholds.xEnd,
			yStart: !hidden.y && scrollTopFromStart > thresholds.yStart,
			yEnd: !hidden.y && scrollTopFromEnd > thresholds.yEnd,
		},
		overflowOffsets: [scrollLeftFromStart, scrollLeftFromEnd, scrollTopFromStart, scrollTopFromEnd],
		thumbY,
		thumbX,
	};
}

/**
 * The scroll position a thumb drag moved to: `delta` is the pointer's distance from where the drag
 * started. A thumb that fills (or overfills) its track doesn't move the scroll.
 */
export function getThumbDragScroll(
	track: TrackMetrics,
	startScroll: number,
	delta: number,
): number {
	const maxThumbOffset = track.trackSize - track.thumbSize - track.padding - track.margin;
	const ratio = maxThumbOffset <= 0 ? 0 : delta / maxThumbOffset;
	return startScroll + ratio * (track.scrollableSize - track.viewportSize);
}

/**
 * The scroll position a press on the track jumps to, centring the thumb on `position` (the
 * pointer's distance from the track's start edge). `null` when the thumb fills its track.
 * A horizontal track in a right-to-left scroll area scrolls into the negative range.
 */
export function getTrackPressScroll(
	track: TrackMetrics,
	position: number,
	horizontalRtl: boolean,
): number | null {
	const clickPosition = position - track.thumbSize / 2 - track.padding + track.margin / 2;
	const maxThumbOffset = track.trackSize - track.thumbSize - track.padding - track.margin;
	if (maxThumbOffset <= 0) {
		return null;
	}
	const ratio = clickPosition / maxThumbOffset;
	const maxScrollDistance = track.scrollableSize - track.viewportSize;
	return horizontalRtl ? -(1 - ratio) * maxScrollDistance : ratio * maxScrollDistance;
}

/**
 * The scroll position a wheel over a scrollbar moves to, clamped to the scroll range. `null` when
 * there is nothing to consume: no movement, or already at the edge it moves towards (the wheel
 * then chains to the page). A horizontal right-to-left range runs from `-maxScroll` to 0.
 */
export function getWheelScroll(
	current: number,
	delta: number,
	maxScroll: number,
	horizontalRtl: boolean,
): number | null {
	if (delta === 0) {
		return null;
	}
	const min = horizontalRtl ? -maxScroll : 0;
	const max = horizontalRtl ? 0 : maxScroll;
	if ((current <= min && delta < 0) || (current >= max && delta > 0)) {
		return null;
	}
	return Math.min(max, Math.max(min, current + delta));
}
