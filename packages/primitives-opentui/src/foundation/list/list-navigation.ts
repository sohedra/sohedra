import type { KeyEvent, Renderable, ScrollBoxRenderable } from "@opentui/core";
import type { ListFocus, ListKeyResult } from "@sohedra/primitives-core/foundation/list";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { keyFactsOf, type OpenTUITypes } from "../kernel/index.js";
import type { ListView } from "./list-types.js";

/**
 * A list's `flexShrink`: in a popup without room for all of it, the list gives way long before what is
 * beside it, such as a search field. An empty scrollbox too, which would take a row.
 */
export const GIVES_WAY = 1000;

/** Boundary: an item is a box, attached by the time it is highlighted. */
const boxOf = (element: OpenTUIElement) => element.renderable as Renderable;

/** The scrollbox `item` is in, if it is in one. */
function scrollBoxAround(item: Renderable): ScrollBoxRenderable | null {
	for (let at = item.parent; at; at = at.parent) {
		if ("scrollChildIntoView" in at) return at as ScrollBoxRenderable;
	}
	return null;
}

/** How a popup list's navigation moves focus in the terminal, and scrolls a long list. */
export const terminalListFocus: ListFocus<OpenTUITypes> = {
	focusItem(element) {
		element.focus();
		return () => {};
	},
	scrollItem(element) {
		const item = boxOf(element);
		scrollBoxAround(item)?.scrollChildIntoView(item, { align: "nearest" });
	},
};

/** Scrolls `list` back to its top. Boundary: a list is a scrollbox, or what a `render` snippet put in its place. */
export function scrollToTop(list: OpenTUIElement | null): void {
	const scroller = list?.renderable as Partial<ScrollBoxRenderable> | null | undefined;
	if (scroller?.scrollTop) {
		scroller.scrollTop = 0;
	}
}

/** Applies what a key on the list returned: stops the event, then moves focus where it says. */
function applyKeyResult(store: ListView, result: ListKeyResult<OpenTUITypes>, event: KeyEvent) {
	if (result.stop) {
		event.preventDefault();
		event.stopPropagation();
	}
	const { focus } = result;
	const moveTo = (element: OpenTUIElement | null) => {
		if (element) element.focus();
	};
	if (focus === "item") store.listNavigation.focusItem();
	else if (focus === "anchor") moveTo(store.popup.anchorElement);
	else if (focus && "item" in focus) {
		moveTo(focus.item);
		terminalListFocus.scrollItem(focus.item);
	} else if (focus) moveTo(focus.element);
}

/** A key on a popup list's trigger: it opens the list or moves its highlight. */
export function listTriggerKeyDown(
	store: ListView,
	trigger: OpenTUIElement,
	event: KeyEvent,
): void {
	const result = store.listNavigation.triggerKeyDown(keyFactsOf(event), { trigger }, event);
	applyKeyResult(store, result, event);
}

/**
 * A key on a popup list's popup, its `element`, or on something in it: it moves the highlight. Returns whether
 * it did.
 */
export function listPopupKeyDown(
	store: ListView,
	event: KeyEvent,
	element: OpenTUIElement | null = store.popup.popupElement,
): boolean {
	if (!element) return false;
	const facts = { element, onPopupFocusElement: true, targetInPopup: true };
	const result = store.listNavigation.popupKeyDown(keyFactsOf(event), facts, event);
	applyKeyResult(store, result, event);
	return result.stop;
}
