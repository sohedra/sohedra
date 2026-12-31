import {
	Emitter,
	FocusMirror,
	type Platform,
	type Scheduler,
} from "@sohedra/primitives-core/foundation/kernel";
// Core's Platform on Lynx's background thread. Order and containment come from the binding's
// mirrored tree; focus is an async UI method.
import { systemInfo, type LynxElement, type PlatformType } from "@sohedra/svelte-lynx";

import { lynxLocale } from "./kernel-locale.svelte.js";
import type { LynxTypes } from "./kernel-types.js";

const PHONES: readonly PlatformType[] = ["Android", "iOS", "Harmony"];

/** Whether the page runs on a phone. */
export function isPhone(): boolean {
	return PHONES.includes(systemInfo.platform);
}

const lynxScheduler: Scheduler = {
	timeout(callback, ms) {
		const id = setTimeout(callback, ms);
		return () => clearTimeout(id);
	},
	frame(callback) {
		const id = requestAnimationFrame(() => callback());
		return () => cancelAnimationFrame(id);
	},
	microtask(callback) {
		let live = true;
		queueMicrotask(() => {
			if (live) {
				callback();
			}
		});
		return () => {
			live = false;
		};
	},
	// Lynx stamps its events with wall-clock time.
	now: () => Date.now(),
};

const tree = {
	contains: (ancestor: LynxElement | null | undefined, node: LynxElement | null | undefined) =>
		ancestor != null && node != null && ancestor.contains(node),
};

/** Where focus is: each focusable part's element reports its own focus and blur. */
export const lynxFocusRecord = new FocusMirror<LynxTypes>({ scheduler: lynxScheduler, tree });

/**
 * Moves focus as the host can. Only a desktop has `setFocus`. A phone focuses a text field, which
 * opens its keyboard; any other element has no `focus` and takes the screen reader's focus, which
 * Harmony can't move.
 */
async function moveFocus(target: LynxElement): Promise<void> {
	if (!isPhone()) {
		await target.invoke("setFocus", { focus: true });
		return;
	}
	try {
		await target.invoke("focus");
	} catch {
		await target.invoke("requestAccessibilityFocus");
	}
}

/** Asks Lynx for the focus. One it refuses (an element that takes none) changes nothing. */
export function askFocus(target: LynxElement): void {
	moveFocus(target).catch(() => {});
}

let focusMoves = 0;

/**
 * How many times a store moved the focus. Lynx tells late where it went, and never of a screen
 * reader's: only this says that it has gone elsewhere.
 */
export const focusMoveCount = (): number => focusMoves;

const itemLayouts = new Emitter<{ changed: undefined }>();
let cancelLook: (() => void) | null = null;

/** Hears that Lynx laid out an item of a collection, which it also does once the item has moved. */
export function itemLaidOut(): void {
	// Lynx tells of each item by itself: the collections look once for all.
	cancelLook?.();
	cancelLook = lynxScheduler.frame(() => itemLayouts.emit("changed", undefined));
}

/** The Lynx platform every root part passes to its store. */
export const lynxPlatform: Platform<LynxTypes> = {
	scheduler: lynxScheduler,
	order: {
		compare: (a, b) => a.compareOrder(b),
		// Lynx tells of an item's new layout, and of no move itself.
		observe: (elements, moved) =>
			itemLayouts.on("changed", () => {
				const isMoved = elements.some(
					(element, index) => index > 0 && elements[index - 1]!.compareOrder(element) > 0,
				);
				if (isMoved) {
					moved();
				}
			}),
	},
	tree,
	focus: {
		focus(target) {
			focusMoves += 1;
			askFocus(target);
		},
		record: lynxFocusRecord,
	},
	locale: lynxLocale,
	form: { requestSubmit() {} },
	events: { none: () => undefined },
};
