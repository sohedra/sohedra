// The web's focus record: core's focus mirror, which the focus and blur events of every window a
// part renders in push into.
import type { FocusMirror, Scheduler } from "@sohedra/primitives-core/foundation/kernel";
import { on } from "svelte/events";

import { ownerWindow } from "./kernel-dom.js";
import { activeElement, contains, getTarget } from "./kernel-shadow-dom.js";
import { TYPEABLE_SELECTOR } from "./kernel-tabbable.js";
import type { WebTypes } from "./kernel-types.js";
import { userAgent } from "./kernel-user-agent.js";

// Safari doesn't match `:focus-visible` when focus came from outside the document.
// @workaround safari-focus-visible-from-outside kind=browser-bug delete-when="Safari matches :focus-visible for focus that came from outside the document"
const isMacSafari = userAgent.os.mac && userAgent.engine.webkit;

const observed = new WeakSet<Window>();
let keyboardModality = true;

function matchesFocusVisible(element: Element): boolean {
	try {
		return element.matches(":focus-visible");
	} catch {
		// Browsers without `:focus-visible` throw on the selector: count the focus as visible.
		return true;
	}
}

function visibleOf(element: Element | null, from: EventTarget | null): boolean {
	if (!element) {
		return false;
	}
	if (isMacSafari && !from) {
		return keyboardModality || element.matches(TYPEABLE_SELECTOR);
	}
	return matchesFocusVisible(element);
}

function pushCurrent(record: FocusMirror<WebTypes>, doc: Document): void {
	const element = activeElement(doc);
	record.moved({ element, visible: element ? matchesFocusVisible(element) : false });
}

function listen(record: FocusMirror<WebTypes>, win: Window): void {
	const doc = win.document;
	on(
		win,
		"focus",
		(event) => {
			if (event.target === win) {
				record.appFocusChanged(true);
				return;
			}
			const target = getTarget(event) as Element | null;
			record.moved({ element: target, visible: visibleOf(target, event.relatedTarget) });
		},
		{ capture: true },
	);
	on(
		win,
		"blur",
		(event) => {
			if (event.target === win) {
				record.appFocusChanged(false);
				return;
			}
			// Where focus goes is known now, before the blurring element's own handlers run: the
			// next element, or what stays active (the body, or the element when the window blurs).
			const next = event.relatedTarget as Element | null;
			record.moved({ element: next ?? activeElement(doc), visible: false });
		},
		{ capture: true },
	);
	if (isMacSafari) {
		on(win, "keydown", () => (keyboardModality = true), { capture: true });
		on(win, "pointerdown", () => (keyboardModality = false), { capture: true });
	}
}

/**
 * `element` was attached: its window's focus feeds `record` from now on (the page's, or an
 * iframe's for a portal into one), and the record learns where focus is there a microtask later.
 */
export function observeFocusIn(
	record: FocusMirror<WebTypes>,
	element: Element,
	scheduler: Scheduler,
): void {
	const win = ownerWindow(element);
	if (observed.has(win)) {
		return;
	}
	observed.add(win);
	listen(record, win);
	scheduler.microtask(() => {
		if (win.document.hasFocus()) {
			pushCurrent(record, win.document);
		}
	});
}

/**
 * `element` is detaching. A focused element that leaves the document fires no blur in every
 * browser: if the record holds it or a descendant, it reads where focus is a microtask later.
 */
export function forgetDetachedFocus(
	record: FocusMirror<WebTypes>,
	element: Element,
	scheduler: Scheduler,
): void {
	const focused = record.element;
	if (!focused || !contains(element, focused)) {
		return;
	}
	scheduler.microtask(() => {
		if (record.element === focused && !focused.isConnected) {
			pushCurrent(record, focused.ownerDocument);
		}
	});
}
