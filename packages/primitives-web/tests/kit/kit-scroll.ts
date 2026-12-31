// Scrolling and measuring a scrolled element: what a scroll area's tests mock (the metrics a
// layout would give), the scroll a test makes, and the wheel a mouse sends.
import { dispatch } from "./kit-events.js";

/**
 * Mocks `values` on `target` as own properties (`clientHeight`, `scrollHeight`, `offsetWidth`, a
 * method), for a measurement the test wants fixed instead of laid out. The ones named in
 * `writable` can be assigned too, as `scrollTop` and `scrollLeft` are.
 */
export function mockProperties(
	target: object,
	values: Record<string, unknown>,
	{ writable = [] }: { writable?: readonly string[] } = {},
): void {
	for (const [key, value] of Object.entries(values)) {
		Object.defineProperty(target, key, {
			configurable: true,
			value,
			...(writable.includes(key) ? { writable: true } : {}),
		});
	}
}

/**
 * Scrolls `element` to `offsets` and sends its `scroll` event at once, as a test does that wants
 * the part's reaction before the browser's own event arrives. Svelte's updates are applied after.
 */
export function scrollWithEvent(
	element: HTMLElement,
	offsets: { top?: number; left?: number },
): void {
	if (offsets.top !== undefined) {
		element.scrollTop = offsets.top;
	}
	if (offsets.left !== undefined) {
		element.scrollLeft = offsets.left;
	}
	dispatch(element, "scroll");
}

/** A wheel event the part may cancel; returns `false` when it did. */
export function wheel(target: EventTarget, init: WheelEventInit): boolean {
	return dispatch(
		target,
		new WheelEvent("wheel", { bubbles: true, cancelable: true, composed: true, ...init }),
	);
}
