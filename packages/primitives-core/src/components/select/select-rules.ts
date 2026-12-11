// Select's pure decisions: why the popup skips its transitions, where a scroller's edges are and
// where a scroll arrow scrolls, item-aligned placement, and how its list is navigated.
import type { Rect, InstantType } from "../../foundation/kernel/index.js";
import type { ListNavigationProps } from "../../foundation/list/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	SelectItemIndicatorState,
	SelectPopupState,
	ItemExtent,
	ItemAlignmentMeasures,
	ItemAlignmentPlan,
	ItemAlignmentSettlement,
	ScrollGrowthMeasures,
	ScrollGrowth,
	SelectNavigationInput,
} from "./select-types.js";

/** Why the popup skips its transitions: the stored type when it is one a select shows. */
export function selectInstantType(stored: InstantType): SelectPopupState["instant"] {
	return stored === "click" || stored === "dismiss" ? stored : undefined;
}

/** How far from an edge (in pixels) a scroll position still counts as at that edge. */
export const SCROLL_EDGE_TOLERANCE_PX = 1;

/** The largest scroll offset of a scroller of `scrollSize` showing `clientSize`. */
export function getMaxScrollOffset(scrollSize: number, clientSize: number): number {
	return Math.max(0, scrollSize - clientSize);
}

/** `value` clamped to `[0, max]`, snapped to an edge within the tolerance. */
export function normalizeScrollOffset(value: number, max: number): number {
	if (max <= 0) {
		return 0;
	}
	const clamped = Math.min(Math.max(value, 0), max);
	const withinStart = clamped <= SCROLL_EDGE_TOLERANCE_PX;
	const withinEnd = max - clamped <= SCROLL_EDGE_TOLERANCE_PX;
	if (withinStart && withinEnd) {
		return clamped <= max - clamped ? 0 : max;
	}
	if (withinStart) {
		return 0;
	}
	return withinEnd ? max : clamped;
}

/** Which scroll arrows show for a scroller at `scrollTop`: up past the start, down before the end. */
export function scrollArrowVisibility(
	scrollHeight: number,
	clientHeight: number,
	scrollTop: number,
): { readonly up: boolean; readonly down: boolean } {
	const max = getMaxScrollOffset(scrollHeight, clientHeight);
	const top = normalizeScrollOffset(scrollTop, max);
	return { up: top > 0, down: top < max };
}

/**
 * Where a hovered scroll arrow scrolls next: up to show the item
 * before the first visible one, down to show the item after the last visible one, below or above
 * the arrow itself.
 */
export function getScrollArrowTarget(
	items: readonly (ItemExtent | null)[],
	up: boolean,
	scrollTop: number,
	clientHeight: number,
	arrowHeight: number,
	maxScrollTop: number,
): number {
	if (up) {
		let firstVisible = 0;
		const visibleTop = scrollTop + arrowHeight - SCROLL_EDGE_TOLERANCE_PX;
		for (let i = 0; i < items.length; i += 1) {
			const item = items[i];
			if (item && item.top >= visibleTop) {
				firstVisible = i;
				break;
			}
		}
		const target = Math.max(0, firstVisible - 1);
		const targetItem = items[target];
		return target < firstVisible && targetItem
			? normalizeScrollOffset(targetItem.top - arrowHeight, maxScrollTop)
			: 0;
	}

	let lastVisible = items.length - 1;
	const visibleBottom = scrollTop + clientHeight - arrowHeight + SCROLL_EDGE_TOLERANCE_PX;
	for (let i = 0; i < items.length; i += 1) {
		const item = items[i];
		if (item && item.top + item.height > visibleBottom) {
			lastVisible = Math.max(0, i - 1);
			break;
		}
	}
	const target = Math.min(items.length - 1, lastVisible + 1);
	const targetItem = items[target];
	return target > lastVisible && targetItem
		? normalizeScrollOffset(
				targetItem.top + targetItem.height - clientHeight + arrowHeight,
				maxScrollTop,
			)
		: maxScrollTop;
}

// The least room, in pixels, between an item-aligned popup and the viewport's left and right edges.
const VIEWPORT_PADDING_LEFT = 5;
const VIEWPORT_PADDING_RIGHT = 5;
// In pixels: a trigger nearer than this to the top or the bottom of the room inside the margins
// leaves no room to align, so the popup falls back to normal positioning.
const TRIGGER_EDGE_THRESHOLD = 20;
// In pixels, for a computed margin or minimum height that is `0` or doesn't parse.
const DEFAULT_MARGIN = 10;
const DEFAULT_MIN_HEIGHT = 100;

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(value, max));
}

const bottom = (rect: Rect) => rect.y + rect.height;
const right = (rect: Rect) => rect.x + rect.width;

/**
 * Where the popup goes so the selected item's text sits over the trigger's value: its left edge,
 * its height down to the viewport's bottom margin, and the scroll that keeps the text in line.
 */
export function planItemAlignment(facts: ItemAlignmentMeasures): ItemAlignmentPlan {
	const { trigger, positioner, value, text } = facts;
	const marginTop = facts.marginTop || DEFAULT_MARGIN;
	const marginBottom = facts.marginBottom || DEFAULT_MARGIN;
	const minHeight = facts.minHeight || DEFAULT_MIN_HEIGHT;
	const viewportHeight = facts.viewportHeight - marginTop - marginBottom;
	// The room from the trigger's top down to the bottom margin.
	const belowTriggerTop = viewportHeight - bottom(trigger) + trigger.height;

	let alignedLeft = facts.rtl ? right(trigger) - positioner.width : trigger.x;
	let offsetY = 0;
	if (text && value) {
		alignedLeft = positioner.x + (facts.rtl ? right(value) - right(text) : value.x - text.x);
		const valueCenter = value.y - trigger.y + value.height / 2;
		const textCenter = text.y - positioner.y + text.height / 2;
		offsetY = textCenter - valueCenter;
	}

	const idealHeight = belowTriggerTop + offsetY + marginBottom + facts.popupBorderBottom;
	const height = Math.min(viewportHeight, idealHeight);
	return {
		left: clamp(
			alignedLeft,
			VIEWPORT_PADDING_LEFT,
			facts.viewportWidth - VIEWPORT_PADDING_RIGHT - positioner.width,
		),
		height,
		marginTop,
		marginBottom,
		scrollTop: idealHeight - height,
		idealHeight,
		viewportHeight,
		// The margins come off a second time: `viewportHeight` already excludes them.
		maxHeight: viewportHeight - marginTop - marginBottom,
		minHeight,
	};
}

/**
 * Settles the placement once the scroller's maximum scroll at the planned height is known: pins
 * the popup to the top or the bottom of the viewport, or falls back to normal positioning when
 * the trigger is too close to an edge, the popup would be shorter than its minimum, or the page
 * is pinch-zoomed (Safari misplaces it then).
 */
export function settleItemAlignment(
	facts: ItemAlignmentMeasures,
	plan: ItemAlignmentPlan,
	maxScrollTop: number,
	pinchZoomed: boolean,
): ItemAlignmentSettlement {
	const { trigger, positioner, text } = facts;
	const isTop = plan.scrollTop >= maxScrollTop - SCROLL_EDGE_TOLERANCE_PX;
	let height = plan.height;
	if (isTop) {
		height = Math.min(plan.viewportHeight, positioner.height) - (plan.scrollTop - maxScrollTop);
	}
	const fallback =
		trigger.y < TRIGGER_EDGE_THRESHOLD ||
		bottom(trigger) > plan.viewportHeight - TRIGGER_EDGE_THRESHOLD ||
		Math.ceil(height) + SCROLL_EDGE_TOLERANCE_PX < Math.min(facts.scrollHeight, plan.minHeight);
	if (fallback || pinchZoomed) {
		return { fallback: true };
	}

	let originY: number | null = null;
	if (text) {
		const textCenter = text.y + text.height / 2;
		originY = clamp(
			positioner.height > 0 ? ((textCenter - positioner.y) / positioner.height) * 100 : 50,
			0,
			100,
		);
	}
	const initialHeight = Math.max(plan.minHeight, height);
	return {
		fallback: false,
		edge: isTop ? "top" : "bottom",
		top:
			isTop && positioner.height < plan.maxHeight
				? Math.max(0, plan.viewportHeight - plan.idealHeight)
				: 0,
		height,
		scrollTop: isTop ? "max" : plan.scrollTop,
		originY,
		reachedMaxHeight: initialHeight === plan.viewportHeight || height >= facts.maxPopupHeight,
	};
}

/**
 * How a popup pinned to the top or bottom of the viewport scrolls: the scroll that is left toward
 * the free edge is turned into height until the popup fills the viewport.
 */
export function planScrollGrowth(facts: ScrollGrowthMeasures): ScrollGrowth {
	const { edge, currentHeight, maxAvailableHeight, scrollTop, maxScrollTop } = facts;
	const isTop = edge === "top";
	const diff = isTop ? maxScrollTop - scrollTop : scrollTop;
	const nextHeight = Math.min(currentHeight + diff, maxAvailableHeight);

	if (diff <= SCROLL_EDGE_TOLERANCE_PX) {
		const delta = clamp(diff, 0, maxAvailableHeight - currentHeight);
		return {
			height: delta > 0 ? currentHeight + delta : null,
			scrollTop: isTop ? maxScrollTop : 0,
			snap: true,
			reachedMaxHeight: maxAvailableHeight - (currentHeight + delta) <= SCROLL_EDGE_TOLERANCE_PX,
		};
	}

	let next: number | "max" | null = null;
	if (maxAvailableHeight - nextHeight > SCROLL_EDGE_TOLERANCE_PX) {
		next = isTop ? "max" : 0;
	} else if (!isTop && scrollTop < maxScrollTop) {
		const overshoot = currentHeight + diff - maxAvailableHeight;
		next = scrollTop - (diff - overshoot);
	}
	const height = Math.ceil(nextHeight);
	return {
		height: height !== 0 ? height : null,
		scrollTop: next,
		snap: false,
		reachedMaxHeight: height >= maxAvailableHeight - SCROLL_EDGE_TOLERANCE_PX,
	};
}

/** The ItemIndicator part's state: its item's selection, and where its exit transition is. */
export function itemIndicatorState(
	selected: boolean,
	transitionStatus: TransitionStatus,
): SelectItemIndicatorState {
	return { selected, transitionStatus };
}

/**
 * How a select's list is navigated. A filterable select keeps focus on its input, which stays in
 * the arrows' loop; it opens on the selected item, else a keyboard opening highlights the first
 * item (the last with ArrowUp).
 */
export function selectListNavigation(facts: SelectNavigationInput): ListNavigationProps {
	const { filter } = facts;
	const common = { enabled: !facts.disabled, focusItemOnHover: facts.highlightItemOnHover };
	if (filter === null) {
		return { ...common, selectedIndex: facts.selectedIndex };
	}
	const selectedIndex = filter.navigateFromSelected ? facts.selectedIndex : null;
	return {
		...common,
		selectedIndex,
		virtual: true,
		loop: true,
		focusItemOnOpen: filter.keyboardOpen || selectedIndex !== null,
		allowEscape: !filter.autoHighlight,
		resetOnPointerLeave: filter.autoHighlight !== "always",
	};
}
