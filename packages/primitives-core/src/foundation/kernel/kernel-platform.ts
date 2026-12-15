// The platform contract: everything core gets from the platform it runs on. A stable contract that
// only grows (packages/primitives-core/ARCHITECTURE.md § The Platform contract), unless the
// maintainer agrees.

import type { Platform } from "./kernel-types.js";

const never = (): (() => void) => noop;
function noop() {}
function noLocale(): never {
	throw new Error("Sohedra: A store with no mounted Root has no locale.");
}

/**
 * The platform of a store no platform runs yet (a handle's fallback store at module scope): no
 * timer fires, time stands still, order, focus and submits do nothing, and a locale formatter or
 * collator throws. Such a store never opens, so nothing asks it for more.
 */
export const inertPlatform: Platform = Object.freeze({
	scheduler: Object.freeze({ timeout: never, frame: never, microtask: never, now: () => 0 }),
	order: Object.freeze({ compare: () => 0 }),
	tree: Object.freeze({ contains: () => false }),
	focus: Object.freeze({
		focus: noop,
		record: Object.freeze({
			element: null,
			visible: false,
			appFocused: true,
			settled: true,
			within: () => false,
		}),
	}),
	locale: Object.freeze({ numberFormat: noLocale, collator: noLocale }),
	form: Object.freeze({ requestSubmit: noop }),
	events: Object.freeze({ none: () => undefined }),
});
