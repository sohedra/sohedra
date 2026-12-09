import { platform as floatingPlatform } from "@floating-ui/dom";
import { REASONS, type Rect } from "@sohedra/primitives-core/foundation/kernel";
import type { PositionerStore } from "@sohedra/primitives-core/foundation/position";
import {
	getMaxScrollOffset,
	type ItemAlignmentMeasures,
	planItemAlignment,
	planScrollGrowth,
	SCROLL_EDGE_TOLERANCE_PX,
	type SelectStore,
	settleItemAlignment,
} from "@sohedra/primitives-core/select";
import { untrack } from "svelte";
import { on } from "svelte/events";

import {
	createChangeEventDetails,
	ownerDocument,
	ownerWindow,
	userAgent,
	webScheduler,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { PositionerCssVariables } from "../../foundation/position/index.js";

/** What Select.Popup tells `useSelectPopupAlignment`, from its options function. */
export interface SelectPopupAlignmentOptions {
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}

/** What `useSelectPopupAlignment` returns. */
export interface SelectPopupAlignment {
	/** The list, or the popup without one, scrolled: an aligned popup grows toward its free edge. */
	handleScroll(scroller: HTMLElement): void;
}

type Scale = { x: number; y: number };

// The positioner's inline styles alignment writes, restored when it ends.
const ALIGNED_PROPERTIES = [
	"top",
	"left",
	"right",
	"height",
	"bottom",
	"min-height",
	"max-height",
	"margin-top",
	"margin-bottom",
] as const;

const TRANSFORM_RESETS = [
	["transform", "none"],
	["scale", "1"],
	["translate", "0 0"],
] as const;

function getScale(element: HTMLElement): Scale {
	// Boundary: Floating UI's DOM platform types `getScale` as a promise or a value; it answers
	// synchronously on the DOM.
	return floatingPlatform.getScale(element) as Scale;
}

function measure(element: Element, scale: Scale): Rect {
	const rect = element.getBoundingClientRect();
	return {
		x: rect.x / scale.x,
		y: rect.y / scale.y,
		width: rect.width / scale.x,
		height: rect.height / scale.y,
	};
}

function maxScrollTop(scroller: HTMLElement): number {
	return getMaxScrollOffset(scroller.scrollHeight, scroller.clientHeight);
}

function maxPopupHeight(styles: CSSStyleDeclaration): number {
	const value = styles.maxHeight;
	return value.endsWith("px") ? parseFloat(value) || Infinity : Infinity;
}

// Transforms move the popup's box: they're removed while measuring.
function unsetTransforms(popup: HTMLElement): () => void {
	const style = popup.style;
	const previousValues = TRANSFORM_RESETS.map(([property, value]) => {
		const previous = style.getPropertyValue(property);
		style.setProperty(property, value, "important");
		return [property, previous] as const;
	});
	return () => {
		for (const [property, previous] of previousValues) {
			if (previous) {
				style.setProperty(property, previous);
			} else {
				style.removeProperty(property);
			}
		}
	};
}

/**
 * Item-aligned placement: once the popup is open and positioned, measures the trigger, the Value,
 * the selected item's text and the viewport, and places the Positioner so that text sits over the
 * trigger's value (the decisions are core's), falling back to normal positioning when it doesn't
 * fit. While pinned to a viewport edge, scrolling the list grows it. It also shows the scroll
 * arrows, and closes the popup on a window resize. Call once while the Popup initialises.
 */
export function useSelectPopupAlignment(
	store: SelectStore<WebTypes>,
	options: () => SelectPopupAlignmentOptions,
	fixed: { readonly positioner: PositionerStore<WebTypes> },
): SelectPopupAlignment {
	const positioner = fixed.positioner;
	// Value-compared, so a new position (Floating UI recomputing) doesn't place the popup again.
	const positioned = $derived(positioner.position.isPositioned);

	// Local bookkeeping: whether this opening was placed, whether it can still grow, and the
	// positioner's inline styles before alignment changed them.
	let initialPlaced = false;
	let reachedMaxHeight = false;
	let saved: Map<string, string> | null = null;

	const updateArrows = (scroller: HTMLElement) =>
		store.scrollArrows.measure(scroller.scrollHeight, scroller.clientHeight, scroller.scrollTop);

	function saveStyles(element: HTMLElement) {
		if (saved) {
			return;
		}
		saved = new Map(ALIGNED_PROPERTIES.map((name) => [name, element.style.getPropertyValue(name)]));
		// An unset `top` or `left` comes back as `0`.
		saved.set("top", saved.get("top") || "0px");
		saved.set("left", saved.get("left") || "0px");
	}

	function restoreSaved(element: HTMLElement | null) {
		if (!element || !saved) {
			return;
		}
		for (const [name, value] of saved) {
			element.style.setProperty(name, value);
		}
	}

	/** The list (or the popup without one) scrolled. */
	function handleScroll(scroller: HTMLElement) {
		const positionerElement = store.popup.positionerElement as HTMLElement | null;
		if (!positionerElement || !store.popup.popupElement || !initialPlaced) {
			return;
		}
		const isTop = positionerElement.style.top === "0px";
		const isBottom = positionerElement.style.bottom === "0px";
		if (reachedMaxHeight || !store.alignItemWithTriggerActive || (!isTop && !isBottom)) {
			updateArrows(scroller);
			return;
		}
		const scale = getScale(positionerElement);
		const win = ownerWindow(positionerElement);
		const styles = win.getComputedStyle(positionerElement);
		const popupStyles = win.getComputedStyle(store.popup.popupElement as HTMLElement);
		const viewportHeight =
			ownerDocument(positionerElement).documentElement.clientHeight -
			parseFloat(styles.marginTop) -
			parseFloat(styles.marginBottom);
		const growth = planScrollGrowth({
			edge: isTop ? "top" : "bottom",
			currentHeight: positionerElement.getBoundingClientRect().height / scale.y,
			maxAvailableHeight: Math.min(viewportHeight, maxPopupHeight(popupStyles)),
			scrollTop: scroller.scrollTop,
			maxScrollTop: maxScrollTop(scroller),
		});
		if (growth.height !== null) {
			positionerElement.style.height = `${growth.height}px`;
		}
		if (growth.snap) {
			scroller.scrollTop = growth.scrollTop as number;
		} else if (growth.scrollTop !== null) {
			// Recomputed after resizing (the client height likely changed).
			const max = maxScrollTop(scroller);
			const target =
				growth.scrollTop === "max" ? max : Math.min(Math.max(growth.scrollTop, 0), max);
			// Adjustments that re-trigger scroll events forever are skipped.
			if (Math.abs(scroller.scrollTop - target) > SCROLL_EDGE_TOLERANCE_PX) {
				scroller.scrollTop = target;
			}
		}
		if (growth.reachedMaxHeight) {
			reachedMaxHeight = true;
		}
		updateArrows(scroller);
	}

	function align(
		trigger: HTMLElement,
		positionerElement: HTMLElement,
		popup: HTMLElement,
		scroller: HTMLElement,
	) {
		saveStyles(positionerElement);
		const restoreTransforms = unsetTransforms(popup);
		try {
			let text = store.textElementAt(store.selection.selectedIndex) as HTMLElement | null;
			if (!text?.isConnected) {
				const first = store.textElementAt(0) as HTMLElement | null;
				text = !store.selection.hasSelectedValue && first?.isConnected ? first : null;
			}
			const value = store.valueElement as HTMLElement | null;
			const win = ownerWindow(positionerElement);
			const doc = ownerDocument(trigger);
			const positionerStyles = win.getComputedStyle(positionerElement);
			const popupStyles = win.getComputedStyle(popup);
			const scale = getScale(trigger);
			const withText = text && value;
			const facts: ItemAlignmentMeasures = {
				rtl: options().rtl,
				trigger: measure(trigger, scale),
				positioner: measure(positionerElement, scale),
				value: withText ? measure(value, scale) : null,
				text: withText ? measure(text as HTMLElement, scale) : null,
				viewportWidth: doc.documentElement.clientWidth,
				viewportHeight: doc.documentElement.clientHeight,
				marginTop: parseFloat(positionerStyles.marginTop),
				marginBottom: parseFloat(positionerStyles.marginBottom),
				minHeight: parseFloat(positionerStyles.minHeight),
				popupBorderBottom: parseFloat(popupStyles.borderBottomWidth),
				maxPopupHeight: maxPopupHeight(popupStyles),
				scrollHeight: scroller.scrollHeight,
			};
			const plan = planItemAlignment(facts);
			const style = positionerElement.style;
			style.left = `${plan.left}px`;
			style.height = `${plan.height}px`;
			// `none` so the explicit height governs, whatever `max-height` the user's CSS sets.
			style.maxHeight = "none";
			style.marginTop = `${plan.marginTop}px`;
			style.marginBottom = `${plan.marginBottom}px`;
			popup.style.height = "100%";

			// Safari misplaces the popup while pinch-zoomed.
			const pinchZoomed = (win.visualViewport?.scale ?? 1) !== 1 && userAgent.engine.webkit;
			const settled = settleItemAlignment(facts, plan, maxScrollTop(scroller), pinchZoomed);
			if (settled.fallback) {
				restoreSaved(positionerElement);
				store.fallBackToAnchoredPosition();
				return;
			}
			if (settled.edge === "top") {
				style.top = `${settled.top}px`;
				style.height = `${settled.height}px`;
				scroller.scrollTop = maxScrollTop(scroller);
			} else {
				style.bottom = "0px";
				scroller.scrollTop = settled.scrollTop as number;
			}
			if (settled.originY !== null) {
				popup.style.setProperty(PositionerCssVariables.transformOrigin, `50% ${settled.originY}%`);
			}
			if (settled.reachedMaxHeight) {
				reachedMaxHeight = true;
			}
			updateArrows(scroller);
			store.alignedOpened();
		} finally {
			restoreTransforms();
		}
	}

	// A closed popup that isn't aligned forgets this opening and gets its styles back.
	$effect(() => {
		const positionerElement = store.popup.positionerElement as HTMLElement | null;
		if (store.popup.open || store.alignItemWithTriggerActive) {
			return;
		}
		untrack(() => {
			initialPlaced = false;
			reachedMaxHeight = false;
			restoreSaved(positionerElement);
		});
	});

	// Measures and places the open popup once Floating UI has positioned it.
	$effect(() => {
		const open = store.popup.open;
		const trigger = store.triggerElement as HTMLElement | null;
		const positionerElement = store.popup.positionerElement as HTMLElement | null;
		const popup = store.popup.popupElement as HTMLElement | null;
		const list = store.listElement as HTMLElement | null;
		const aligned = store.alignItemWithTriggerActive;
		// Placing reads these untracked: a change in either places the popup again.
		void store.highlightItemOnHover;
		void options().rtl;
		if (!open || !trigger || !positionerElement || !popup || (aligned && !positioned)) {
			return;
		}
		if (untrack(() => store.popup.transitionStatus) === "ending") {
			return;
		}
		initialPlaced = true;
		popup.style.removeProperty(PositionerCssVariables.transformOrigin);
		if (!aligned) {
			// The list owns scrolling once it has mounted; this re-runs (canceling a stale frame) then.
			return webScheduler.frame(() => updateArrows(list ?? popup));
		}
		untrack(() => align(trigger, positionerElement, popup, list ?? popup));
	});

	// An aligned popup closes on a window resize, which would misplace it.
	$effect(() => {
		const positionerElement = store.popup.positionerElement as HTMLElement | null;
		if (!store.alignItemWithTriggerActive || !positionerElement || !store.popup.open) {
			return;
		}
		const win = ownerWindow(positionerElement);
		return on(win, "resize", (event) =>
			store.popup.setOpen(false, createChangeEventDetails(REASONS.windowResize, event)),
		);
	});

	return { handleScroll };
}
