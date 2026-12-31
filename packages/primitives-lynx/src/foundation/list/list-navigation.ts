import type { ListFocus, ListKeyResult } from "@sohedra/primitives-core/foundation/list";
import type { LynxElement, LynxKeyEvent } from "@sohedra/svelte-lynx";

import { keyFactsOf, lynxPlatform, type LynxTypes, takeKey } from "../kernel/index.js";
import type { ListView } from "./list-types.js";

/** How long Lynx may take to tell an item of the focus the list asked it for, in ms. */
const TOLD_WITHIN = 1000;
/** For each item, the ends of the waits for a focus that the list asked for and it hasn't heard of yet. */
const waits = new WeakMap<LynxElement, (() => void)[]>();

function awaitFocus(item: LynxElement): void {
	const pending = waits.get(item) ?? [];
	waits.set(item, pending);
	// One that has the focus already hears of nothing.
	pending.push(lynxPlatform.scheduler.timeout(() => void pending.shift(), TOLD_WITHIN));
}

/**
 * Whether the focus that `item` hears of answers the list, which has highlighted it before and may have gone on
 * since: two quick keys ask twice. Asked once per focus.
 */
export function isAskedFocus(item: LynxElement): boolean {
	const cancel = waits.get(item)?.shift();
	cancel?.();
	return cancel !== undefined;
}

/**
 * How a popup list's navigation moves focus on Lynx, and scrolls a long list. The item goes to the
 * middle: Lynx scrolls nothing for `nearest`.
 */
export const lynxListFocus: ListFocus<LynxTypes> = {
	focusItem(element) {
		awaitFocus(element);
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
	if (result.stop) {
		takeKey(event);
	}
	const { focus } = result;
	const moveTo = (element: LynxElement | null) => {
		if (element) {
			lynxPlatform.focus.focus(element);
		}
	};
	if (focus === "item") {
		store.listNavigation.focusItem();
	} else if (focus === "anchor") {
		moveTo(store.popup.anchorElement);
	} else if (focus && "item" in focus) {
		moveTo(focus.item);
		lynxListFocus.scrollItem(focus.item);
	} else if (focus) {
		moveTo(focus.element);
	}
}

/** A key on a popup list's trigger: it opens the list or moves its highlight. */
export function listTriggerKeyDown(
	store: ListView,
	trigger: LynxElement,
	event: LynxKeyEvent,
): void {
	const result = store.listNavigation.triggerKeyDown(keyFactsOf(event), { trigger }, event);
	applyKeyResult(store, result, event);
}

/** A key on a popup list's popup or on one of its items: it moves the highlight. */
export function listPopupKeyDown(store: ListView, event: LynxKeyEvent): void {
	const element = store.popup.popupElement;
	if (!element) return;
	const facts = { element, onPopupFocusElement: true, targetInPopup: true };
	const result = store.listNavigation.popupKeyDown(keyFactsOf(event), facts, event);
	applyKeyResult(store, result, event);
}
