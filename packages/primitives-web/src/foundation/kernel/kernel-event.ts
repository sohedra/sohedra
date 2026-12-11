import type {
	InteractionEventType,
	KeyFacts,
	PointerType,
	SohedraEvent,
} from "@sohedra/primitives-core/foundation/kernel";

import { userAgent } from "./kernel-user-agent.js";

/**
 * The web's mapping of a native event onto core's event types: core spells them as the web
 * does, so a type core interprets passes on as it is, and any other is `undefined`.
 */
export function getInteractionEventType(event: Event): InteractionEventType | undefined {
	switch (event.type) {
		case "click":
		case "mousedown":
		case "keydown":
		case "keyup":
		case "mouseenter":
		case "mousemove":
			return event.type;
		default:
			return undefined;
	}
}

/**
 * The web's mapping of an event's pointer type onto core's: `mouse`, `pen` and `touch` pass on as
 * they are; an empty, missing (a `MouseEvent` click) or non-standard one is `""`, a device the
 * browser can't tell.
 */
export function getPointerType(event: Event): PointerType {
	const type = isPointerEvent(event) ? event.pointerType : undefined;
	return type === "mouse" || type === "pen" || type === "touch" ? type : "";
}

/** Prevents the event's default and stops its propagation. */
export function stopEvent(event: Event): void {
	event.preventDefault();
	event.stopPropagation();
}

/**
 * Whether `event` is a pointer event. Read from its fields, since `instanceof` fails for an event
 * of another window (an iframe's).
 */
export function isPointerEvent(event: Event): event is PointerEvent {
	return "pointerType" in event;
}

/** Whether `event` is a mouse event, a pointer event among them. Read from its fields, as above. */
export function isMouseEvent(event: Event): event is MouseEvent {
	return "button" in event && "buttons" in event;
}

/** A click made without a pointer: keyboard, assistive technology or `element.click()`. */
export function isVirtualClick(event: MouseEvent): boolean {
	const pointerType = isPointerEvent(event) ? event.pointerType : undefined;
	if (pointerType === "" && event.isTrusted) {
		return true;
	}
	// A screen reader's click on Android carries a pointer type, so there a virtual click is a
	// `click` with the primary button down.
	// @workaround android-virtual-click-pointer-type kind=browser-bug delete-when="Android sends a screen reader's click without a pointer type"
	if (userAgent.os.android && pointerType) {
		return event.type === "click" && event.buttons === 1;
	}
	return event.detail === 0 && !pointerType;
}

/** A pointer event a screen reader synthesized. */
export function isVirtualPointerEvent(event: PointerEvent): boolean {
	// Android's real presses can report a zero size and its screen reader's a pressed button, so
	// both size tests skip it there.
	// @workaround android-zero-size-press kind=browser-bug delete-when="Android tells real presses from a screen reader's by their size and buttons"
	return (
		(!userAgent.os.android && event.width === 0 && event.height === 0) ||
		(event.type === "pointerdown" &&
			event.width === 1 &&
			event.height === 1 &&
			event.pressure === 0 &&
			event.detail === 0 &&
			event.pointerType === "mouse" &&
			(userAgent.os.android || event.buttons === 0)) ||
		(event.width < 1 &&
			event.height < 1 &&
			event.pressure === 0 &&
			event.detail === 0 &&
			event.pointerType === "touch")
	);
}

/** The event change details carry when there is no native event. */
export function fallbackEvent(): Event {
	return new Event("sohedra");
}

/** Adds `preventSohedraHandler()` to an event, for handlers that call user handlers themselves. */
export function makeEventPreventable<E extends Event>(event: E): SohedraEvent<E> {
	const preventable = event as SohedraEvent<E> & { sohedraHandlerPrevented?: boolean };
	preventable.preventSohedraHandler = () => {
		preventable.sohedraHandlerPrevented = true;
	};
	return preventable;
}

/** A key as core reads it. Chrome fires a second key while an input method composes (`which` 229). */
export function getKeyInput(event: KeyboardEvent): KeyFacts {
	return {
		key: event.key,
		shiftKey: event.shiftKey,
		ctrlKey: event.ctrlKey,
		metaKey: event.metaKey,
		altKey: event.altKey,
		composing: event.which === 229,
	};
}
