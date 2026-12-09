// Synthetic events, for what no real input produces (an event sequence, a click count, a pointer
// type, a key state). Each is dispatched bubbling and composed, and Svelte's updates are applied
// after it, so the next event meets what this one rendered.
import { flushSync } from "svelte";
import type { Locator } from "vitest/browser";

type Init = PointerEventInit &
	KeyboardEventInit &
	CompositionEventInit &
	FocusEventInit &
	TouchEventInit;

/** Events that neither bubble nor can be cancelled, as the browser sends them. */
const NOT_BUBBLING = new Set(["mouseenter", "mouseleave", "pointerenter", "pointerleave"]);
const NOT_CANCELABLE = new Set([...NOT_BUBBLING, "pointercancel", "focusin", "focusout"]);

function create(type: string, init: Init): Event {
	const options: Init = {
		bubbles: !NOT_BUBBLING.has(type),
		cancelable: !NOT_CANCELABLE.has(type),
		composed: true,
		...init,
	};
	if (type.startsWith("pointer")) return new PointerEvent(type, options);
	if (type.startsWith("mouse") || type === "click" || type === "contextmenu") {
		return new MouseEvent(type, options);
	}
	if (type.startsWith("key")) return new KeyboardEvent(type, options);
	if (type.startsWith("composition")) return new CompositionEvent(type, options);
	if (type.startsWith("focus") || type === "blur") return new FocusEvent(type, options);
	// WebKit on the desktop has no TouchEvent: a plain event there.
	if (type.startsWith("touch") && typeof TouchEvent === "function") {
		return new TouchEvent(type, options);
	}
	return new Event(type, options);
}

/**
 * Dispatches a `type` event with `init` at `target` (or dispatches `event` as it is), then
 * applies Svelte's pending updates. Returns `false` when a listener cancelled it.
 */
export function dispatch(target: EventTarget | Locator, type: string, init?: Init): boolean;
export function dispatch(target: EventTarget | Locator, event: Event): boolean;
export function dispatch(
	target: EventTarget | Locator,
	typeOrEvent: string | Event,
	init: Init = {},
): boolean {
	const element = "element" in target ? target.element() : target;
	const event = typeof typeOrEvent === "string" ? create(typeOrEvent, init) : typeOrEvent;
	const result = element.dispatchEvent(event);
	flushSync();
	return result;
}

/**
 * A finger's press on `target` as a page sees it before the click: `pointerdown` of type `touch`,
 * then the compatibility `mousedown`. No real input presses with a touch pointer in the tests.
 */
export function touchPress(target: EventTarget | Locator): void {
	dispatch(target, "pointerdown", { pointerType: "touch" });
	dispatch(target, "mousedown");
}

/**
 * The mouse moving onto `target` as a page sees it, with a movement. Playwright's hover first
 * scrolls a partly hidden element into view, which would move a list the test watches, and its
 * WebKit reports no movement.
 */
export function moveOnto(target: EventTarget | Locator): void {
	for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove"]) {
		dispatch(target, type, { pointerType: "mouse" });
	}
	dispatch(target, "mousemove", { movementX: 1, movementY: 1 });
}

/**
 * A mouse click on `target` as the originals' user-event makes it, with no hit test: `pointerdown`,
 * `mousedown`, focus, `pointerup`, `mouseup`, then `click`. For a target a real pointer can't reach
 * (under a modal popup's backdrop) where the original clicked it by script.
 */
export function scriptedClick(target: EventTarget | Locator): void {
	const element = "element" in target ? target.element() : target;
	dispatch(element, "pointerdown", { pointerType: "mouse", button: 0, buttons: 1 });
	dispatch(element, "mousedown", { button: 0, buttons: 1, detail: 1 });
	if (element instanceof HTMLElement) {
		element.focus();
	}
	dispatch(element, "pointerup", { pointerType: "mouse", button: 0 });
	dispatch(element, "mouseup", { button: 0, detail: 1 });
	dispatch(element, "click", { button: 0, detail: 1 });
}

/**
 * A screen reader's press on `target` as Chromium reports it (TalkBack, VoiceOver, NVDA): a 1×1
 * mouse press with no pressure and no buttons, then a click with `detail: 0`. Focus stays put.
 */
export function screenReaderPress(target: EventTarget | Locator): void {
	const pointer = { pointerType: "mouse", width: 1, height: 1, pressure: 0 };
	dispatch(target, "pointerdown", { ...pointer, detail: 0, buttons: 0 });
	dispatch(target, "mousedown", { detail: 0 });
	dispatch(target, "pointerup", pointer);
	dispatch(target, "mouseup", { detail: 0 });
	dispatch(target, "click", { detail: 0 });
}
