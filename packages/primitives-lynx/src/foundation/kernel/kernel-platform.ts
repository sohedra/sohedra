import {
	FocusMirror,
	type Platform,
	type Scheduler,
} from "@sohedra/primitives-core/foundation/kernel";
// Core's Platform on Lynx's background thread. Order and containment come from the binding's
// mirrored tree; focus is an async UI method. PrimJS has no Intl, so numbers and collation fall back
// to plain forms.
import { systemInfo, type LynxElement, type PlatformType } from "@sohedra/svelte-lynx";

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
			if (live) callback();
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

/** The Lynx platform every root part passes to its store. */
export const lynxPlatform: Platform<LynxTypes> = {
	scheduler: lynxScheduler,
	order: { compare: (a, b) => a.compareOrder(b) },
	tree,
	focus: {
		focus(target) {
			// A focus Lynx refuses (an element that takes none) changes nothing.
			moveFocus(target).catch(() => {});
		},
		record: lynxFocusRecord,
	},
	locale: {
		numberFormat: () => ({
			format: String,
			formatToParts: (value) => [{ type: "integer", value: String(value) }],
		}),
		collator: () => ({ compare: (a, b) => (a < b ? -1 : a > b ? 1 : 0) }),
	},
	form: { requestSubmit() {} },
	events: { none: () => undefined },
};
