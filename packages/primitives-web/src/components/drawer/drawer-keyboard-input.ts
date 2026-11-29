// The DOM facts Drawer.VirtualKeyboardProvider reads and the focus tricks it plays: which element
// a tap opens the keyboard for, the scroll container that brings a field above the keyboard, and
// focusing a field without WebKit scrolling the page.
import { findScrollableTouchTarget, getElementAtPoint } from "../../foundation/gesture/index.js";
import {
	activeElement,
	closest,
	getParentNode,
	isHTMLElement,
	ownerDocument,
	ownerWindow,
} from "../../foundation/kernel/index.js";

const INPUT_TAP_HIT_SLOP = 16;
const KEYBOARD_INPUT_TYPES = new Set([
	"email",
	"number",
	"password",
	"search",
	"tel",
	"text",
	"url",
]);
const INTERACTIVE_SELECTOR =
	'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),' +
	"input:not([type='hidden']):not([disabled]),[contenteditable]:not([contenteditable='false']),textarea:not([disabled])";

/** A tap that opens the keyboard: the field to focus, and the element the tap clicks. */
export interface KeyboardTouchTarget {
	readonly focusTarget: HTMLElement;
	readonly clickTarget: HTMLElement;
}

/**
 * The lift point landed on another interactive element or label: the tap is theirs, and the
 * touch's start target must not take it.
 */
export const KEYBOARD_TAP_BLOCKED = Symbol("KeyboardTapBlocked");

function isKeyboardInputElement(element: HTMLElement): boolean {
	if (element.isContentEditable) {
		return true;
	}
	const win = ownerWindow(element);
	if (
		element instanceof win.HTMLTextAreaElement ||
		(element instanceof win.HTMLInputElement && KEYBOARD_INPUT_TYPES.has(element.type))
	) {
		// A disabled control can't take focus or open the keyboard.
		return !element.matches(":disabled");
	}
	return false;
}

// An inherited-editable descendant isn't focusable: the editing host is.
function getContentEditableHost(element: HTMLElement): HTMLElement {
	let host = element;
	while (host.parentElement?.isContentEditable) {
		host = host.parentElement;
	}
	return host;
}

/** The field a focus or tap on `target` opens the keyboard for (through a label too). */
export function resolveKeyboardInputTarget(target: EventTarget | null): HTMLElement | null {
	if (!isHTMLElement(target)) {
		return null;
	}
	if (isKeyboardInputElement(target)) {
		return target.isContentEditable ? getContentEditableHost(target) : target;
	}
	const control = (closest(target, "label") as HTMLLabelElement | null)?.control ?? null;
	return isHTMLElement(control) && isKeyboardInputElement(control) ? control : null;
}

/** The keyboard target of a tap whose start landed on `target`. */
export function resolveKeyboardTouchTarget(target: EventTarget | null): KeyboardTouchTarget | null {
	if (!isHTMLElement(target)) {
		return null;
	}
	const focusTarget = resolveKeyboardInputTarget(target);
	return focusTarget ? { focusTarget, clickTarget: target } : null;
}

function isInteractive(element: Element | null): boolean {
	return closest(element, INTERACTIVE_SELECTOR) != null;
}

/**
 * The keyboard target at a tap's lift point, probing a little around it (iOS retargets taps while
 * the page reacts to the keyboard), unless the point is on another interactive element.
 */
export function resolveKeyboardTouchTargetFromPoint(
	root: Node,
	x: number,
	y: number,
): KeyboardTouchTarget | typeof KEYBOARD_TAP_BLOCKED | null {
	const exact = getElementAtPoint(root, x, y);
	if (isHTMLElement(exact)) {
		const focusTarget = resolveKeyboardInputTarget(exact);
		if (focusTarget) {
			return { focusTarget, clickTarget: exact };
		}
	}
	if (isInteractive(exact) || closest(exact, "label") != null) {
		return KEYBOARD_TAP_BLOCKED;
	}
	for (const [dx, dy] of [
		[0, INPUT_TAP_HIT_SLOP],
		[0, -INPUT_TAP_HIT_SLOP],
		[INPUT_TAP_HIT_SLOP, 0],
		[-INPUT_TAP_HIT_SLOP, 0],
	]) {
		const focusTarget = resolveKeyboardInputTarget(getElementAtPoint(root, x + dx, y + dy));
		if (focusTarget) {
			return { focusTarget, clickTarget: focusTarget };
		}
	}
	return null;
}

/** Clicks `target` at the tap's point: the click a prevented `touchend` no longer sends. */
export function dispatchKeyboardClick(
	target: HTMLElement,
	point: { clientX: number; clientY: number },
) {
	const win = ownerWindow(target);
	const ClickEvent = win.PointerEvent ?? win.MouseEvent;
	target.dispatchEvent(
		new ClickEvent("click", {
			bubbles: true,
			cancelable: true,
			clientX: point.clientX,
			clientY: point.clientY,
			detail: 1,
			view: win,
		}),
	);
}

/**
 * Overrides the painted geometry WebKit samples when an element gains focus (hidden, moved by
 * `translateY`), until the returned restore runs; the caller restores before the next paint.
 */
export function overrideGeometryDuringFocus(target: HTMLElement, translateY: number): () => void {
	const { opacity, transform, transition } = target.style;
	target.style.transition = "none";
	target.style.opacity = "0";
	target.style.transform = `translateY(${translateY}px)`;
	return () => {
		target.style.opacity = opacity;
		target.style.transform = transform;
		target.style.transition = transition;
	};
}

/** Focuses a field inside the tap's gesture (iOS opens the keyboard only then) without scrolling. */
export function focusKeyboardInputWithoutPageScroll(target: HTMLElement): void {
	const wasFocused = activeElement(ownerDocument(target)) === target;
	const restore = overrideGeometryDuringFocus(target, -2000);
	try {
		if (wasFocused) {
			target.blur();
		}
		target.focus({ preventScroll: true });
	} finally {
		restore();
	}
}

/**
 * The scroll container that moves a field out from under the keyboard: a scrolling ancestor (from
 * the field's parent, across shadow roots), else one that scrolls once slack is added.
 */
export function findKeyboardScrollTarget(
	target: HTMLElement,
	root: HTMLElement,
): HTMLElement | null {
	const start = getParentNode(target);
	return (
		findScrollableTouchTarget(start, root, "vertical") ??
		findScrollableTouchTarget(start, root, "vertical", true)
	);
}
