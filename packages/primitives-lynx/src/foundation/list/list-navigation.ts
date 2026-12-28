import type { ListFocus, ListKeyResult } from "@sohedra/primitives-core/foundation/list";
import type { LynxElement, LynxKeyEvent } from "@sohedra/svelte-lynx";

import { keyFactsOf, lynxPlatform, type LynxTypes, takeKey } from "../kernel/index.js";
import type { ListView } from "./list-types.js";

/**
 * How a popup list's navigation moves focus on Lynx, and scrolls a long list. The item goes to the
 * middle: Lynx scrolls nothing for `nearest`.
 */
export const lynxListFocus: ListFocus<LynxTypes> = {
	focusItem(element) {
		lynxPlatform.focus.focus(element);
		return () => {};
	},
	scrollItem(element) {
		element
			.invoke("scrollIntoView", { scrollIntoViewOptions: { block: "center", behavior: "none" } })
			.catch(() => {});
	},
};

/** Scrolls `list`, a scroll-view, to its start. Android scrolls nowhere without an `index`. */
export function scrollToStart(list: LynxElement | null): void {
	list?.invoke("scrollTo", { index: 0, smooth: false }).catch(() => {});
}

/** Applies what a key on the list returned: takes the key, then moves focus where it says. */
function applyKeyResult(store: ListView, result: ListKeyResult<LynxTypes>, event: LynxKeyEvent) {
	if (result.stop) takeKey(event);
	const { focus } = result;
	const moveTo = (element: LynxElement | null) => {
		if (element) lynxPlatform.focus.focus(element);
	};
	if (focus === "item") store.listNavigation.focusItem();
	else if (focus === "anchor") moveTo(store.popup.anchorElement);
	else if (focus && "item" in focus) {
		moveTo(focus.item);
		lynxListFocus.scrollItem(focus.item);
	} else if (focus) moveTo(focus.element);
}

/**
 * A key on a popup list's trigger: it opens the list or moves its highlight. Returns whether it did
 * something, which is all it does then.
 */
export function listTriggerKeyDown(
	store: ListView,
	trigger: LynxElement,
	event: LynxKeyEvent,
): boolean {
	const result = store.listNavigation.triggerKeyDown(keyFactsOf(event), { trigger }, event);
	applyKeyResult(store, result, event);
	return result.stop;
}

/** A key on a popup list's popup or on one of its items: it moves the highlight. */
export function listPopupKeyDown(store: ListView, event: LynxKeyEvent): void {
	const element = store.popup.popupElement;
	if (!element) return;
	const facts = { element, onPopupFocusElement: true, targetInPopup: true };
	const result = store.listNavigation.popupKeyDown(keyFactsOf(event), facts, event);
	applyKeyResult(store, result, event);
}
