// The web's focus record: core's focus mirror, which the focus and blur events of every window a
// part renders in push into.
import {
	FocusMirror,
	type FocusFacts,
	type Scheduler,
} from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";
import { on } from "svelte/events";

import { ownerWindow } from "./kernel-dom.js";
import { activeElement, contains, getTarget } from "./kernel-shadow-dom.js";
import { TYPEABLE_SELECTOR } from "./kernel-tabbable.js";
import type { WebTypes } from "./kernel-types.js";
import { userAgent } from "./kernel-user-agent.js";

// Safari doesn't match `:focus-visible` when focus came from outside the document.
// @workaround safari-focus-visible-from-outside kind=browser-bug delete-when="Safari matches :focus-visible for focus that came from outside the document"
const isMacSafari = userAgent.os.mac && userAgent.engine.webkit;

let mirror: FocusMirror<WebTypes> | null = null;
const observed = new WeakSet<Window>();
let appFocused = true;
let keyboardModality = true;
// The last push, kept outside the mirror: reading the mirror here, inside the effect that moved
// focus, would make that effect depend on it.
let last: { element: Element | null; visible: boolean } = { element: null, visible: false };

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

function push(record: FocusMirror<WebTypes>, element: Element | null, visible: boolean): void {
	last = { element, visible };
	record.moved({ element, visible, appFocused });
}

function listen(record: FocusMirror<WebTypes>, win: Window): void {
	observed.add(win);
	const doc = win.document;
	on(
		win,
		"focus",
		(event) => {
			if (event.target === win) {
				appFocused = true;
				push(record, activeElement(doc), last.visible);
				return;
			}
			const target = getTarget(event) as Element | null;
			push(record, target, visibleOf(target, (event as FocusEvent).relatedTarget));
		},
		{ capture: true },
	);
	on(
		win,
		"blur",
		(event) => {
			if (event.target === win) {
				appFocused = false;
				push(record, last.element, last.visible);
				return;
			}
			// Where focus goes is known now, before the blurring element's own handlers run: the
			// next element, or what stays active (the body, or the element when the window blurs).
			const next = (event as FocusEvent).relatedTarget as Element | null;
			push(record, next ?? activeElement(doc), false);
		},
		{ capture: true },
	);
	if (isMacSafari) {
		on(win, "keydown", () => (keyboardModality = true), { capture: true });
		on(win, "pointerdown", () => (keyboardModality = false), { capture: true });
	}
}

function pushCurrent(record: FocusMirror<WebTypes>, doc: Document): void {
	const current = activeElement(doc);
	push(record, current, current ? matchesFocusVisible(current) : false);
}

/** Where focus is on the page, recorded from the first time something asks. */
export function webFocusRecord(scheduler: Scheduler): FocusFacts<WebTypes> {
	return mirror ?? start(scheduler);
}

function start(scheduler: Scheduler): FocusMirror<WebTypes> {
	const record = new FocusMirror<WebTypes>({ scheduler, tree: { contains } });
	mirror = record;
	if (typeof window !== "undefined") {
		listen(record, window);
		// The first read can come from a store's `$derived`: the first push writes outside it.
		untrack(() => pushCurrent(record, window.document));
	}
	return record;
}

/**
 * `element` was attached: its window's focus feeds the record too (a portal into an iframe). The
 * record learns where focus is there a microtask later, outside any reaction.
 */
export function observeFocusIn(element: Element, scheduler: Scheduler): void {
	const win = ownerWindow(element);
	if (observed.has(win)) {
		return;
	}
	const record = mirror ?? start(scheduler);
	if (observed.has(win)) {
		return;
	}
	listen(record, win);
	scheduler.microtask(() => {
		if (win.document.hasFocus()) {
			pushCurrent(record, win.document);
		}
	});
}
