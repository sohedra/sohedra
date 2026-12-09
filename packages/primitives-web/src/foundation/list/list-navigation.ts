// A popup list's navigation on the web: how focus moves, which the Root gives its store, and the
// trigger, the popup and each item translating their events for it.
import type { CollectionStore } from "@sohedra/primitives-core/foundation/collection";
import type {
	ListFocus,
	ListKeyResult,
	ListNavigation,
} from "@sohedra/primitives-core/foundation/list";
import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

import { getPopupFocusElement } from "../focus/index.js";
import {
	activeElement,
	contains,
	enqueueFocus,
	getKeyInput,
	getTarget,
	isElement,
	isHTMLElement,
	isVirtualClick,
	isVirtualPointerEvent,
	ownerDocument,
	type Props,
	stopEvent,
	userAgent,
	type WebTypes,
} from "../kernel/index.js";

/** What a popup list's wiring reads of its popup. A part hands its store over as it is. */
export interface ListView {
	/** The list's navigation in core. */
	readonly listNavigation: ListNavigation<WebTypes>;
	/** The items. */
	readonly collection: Pick<CollectionStore<WebTypes>, "elements" | "indexOf">;
	/**
	 * The list's popup: its element, whose focus element takes focus when no item holds it, and
	 * the trigger it is anchored to.
	 */
	readonly popup: { readonly popupElement: Element | null; readonly anchorElement: Element | null };
}

// WebKit fires zero-delta pointer moves when the list scrolls under a still pointer.
function isStationaryWebKitPointer(event: MouseEvent): boolean {
	return userAgent.engine.webkit && event.movementX === 0 && event.movementY === 0;
}

/** Applies what a key on the list returned: stops the event, then moves focus where it says. */
function applyKeyResult(store: ListView, result: ListKeyResult, event: KeyboardEvent): void {
	if (result.stop) {
		stopEvent(event);
	}
	const focus = result.focus;
	if (focus === undefined) {
		return;
	}
	if (focus === "item") {
		store.listNavigation.focusItem();
	} else if (focus === "anchor") {
		if (isHTMLElement(store.popup.anchorElement)) {
			store.popup.anchorElement.focus();
		}
	} else if ("item" in focus) {
		// The parent's item a nested list's close key moved to: revealed to the nearest edge, as
		// the parent's own keys reveal it.
		if (isHTMLElement(focus.item)) {
			focus.item.focus({ preventScroll: true });
			webListFocus.scrollItem(focus.item);
		}
	} else if (isHTMLElement(focus.element)) {
		// The element a virtually focused parent keeps focus on.
		focus.element.focus();
	}
}

/** How a popup list's navigation moves focus on the web: the page's pending focus, and scrolling. */
export const webListFocus: ListFocus<WebTypes> = Object.freeze({
	focusItem: (element: Element, sync: boolean) =>
		enqueueFocus(element as HTMLElement, { sync, preventScroll: true }),
	scrollItem: (element: Element) =>
		(element as HTMLElement).scrollIntoView?.({ block: "nearest", inline: "nearest" }),
});

/**
 * A key on a popup list's trigger, or on the element that holds focus for a virtually navigated
 * list (a filter input): it opens the list or moves its highlight.
 */
export function listTriggerKeyDown(
	store: ListView,
	event: KeyboardEvent & { currentTarget: HTMLElement },
): void {
	const trigger = event.currentTarget;
	const result = store.listNavigation.triggerKeyDown(
		getKeyInput(event),
		{ trigger, focusInside: contains(trigger, activeElement(ownerDocument(trigger))) },
		event,
	);
	applyKeyResult(store, result, event);
}

/**
 * A popup list's trigger: its keys open the list or move its highlight, focusing it clears the
 * highlight, and how a press arrives tells the next opening whether to highlight an item.
 */
export function useListNavigationTrigger(store: ListView): {
	readonly props: Props;
} {
	// The store's navigation is read at each event: a handle's Root may attach after the trigger.
	const onPointer: PointerEventHandler<HTMLElement> = (event) =>
		store.listNavigation.triggerPointer(isVirtualPointerEvent(event));
	const onMouse: MouseEventHandler<HTMLElement> = (event) =>
		store.listNavigation.triggerMouse(isVirtualClick(event));
	return {
		props: {
			onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
				listTriggerKeyDown(store, event);
			},
			onfocus(event: FocusEvent) {
				if (event.target === event.currentTarget) {
					store.listNavigation.triggerFocus(event);
				}
			},
			onpointerdown: onPointer,
			onpointerenter: onPointer,
			onmousedown: onMouse,
			onclick: onMouse,
		},
	};
}

/**
 * A popup list's popup: its keys move the highlight (Shift+Tab closes it), and a moving pointer
 * makes hovering lead again.
 */
export function useListNavigationPopup(store: ListView): {
	readonly props: Props;
} {
	const nav = store.listNavigation;
	return {
		props: {
			onkeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
				const currentTarget = event.currentTarget;
				const focused = activeElement(ownerDocument(currentTarget));
				const target = getTarget(event) as Element | null;
				const popupFocus = getPopupFocusElement(store.popup.popupElement as HTMLElement | null);
				const result = nav.popupKeyDown(
					getKeyInput(event),
					{
						fromInside: contains(currentTarget, focused),
						focusOutsideItems: !store.collection.elements.some((item) =>
							contains(item as Element, focused),
						),
						onPopupFocusElement: currentTarget === popupFocus,
						targetInPopup: target == null || contains(popupFocus, target),
					},
					event,
				);
				applyKeyResult(store, result, event);
			},
			onpointermove(event: PointerEvent) {
				if (!isStationaryWebKitPointer(event)) {
					nav.popupPointerMove();
				}
			},
		},
	};
}

/**
 * A popup list's item: focusing it or moving the pointer over it highlights it, and the pointer
 * leaving it, other than onto another item's content, clears the highlight.
 */
export function useListNavigationItem(store: ListView): {
	readonly props: Props;
} {
	const nav = store.listNavigation;
	const indexOf = (event: Event) => store.collection.indexOf(event.currentTarget as Element);
	return {
		props: {
			onfocus(event: FocusEvent) {
				nav.itemFocus(indexOf(event), event);
			},
			onmousemove(event: MouseEvent) {
				if (!isStationaryWebKitPointer(event)) {
					nav.itemPointerMove(indexOf(event), event);
				}
			},
			onpointerleave(event: PointerEvent) {
				const related = isElement(event.relatedTarget) ? event.relatedTarget : null;
				const intoItem = store.collection.elements.some((item) =>
					contains(item as Element, related),
				);
				const result = nav.itemPointerLeave(
					{ touch: event.pointerType === "touch", intoItem },
					event,
				);
				// Focus goes back to the popup only while it is inside the popup.
				const popupFocus = getPopupFocusElement(store.popup.popupElement as HTMLElement | null);
				if (
					result !== null &&
					popupFocus &&
					contains(popupFocus, activeElement(ownerDocument(popupFocus)))
				) {
					popupFocus.focus({ preventScroll: true });
				}
			},
		},
	};
}
