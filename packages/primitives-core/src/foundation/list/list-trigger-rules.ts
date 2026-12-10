// What a press on a list popup's trigger asks for.
import type { InteractionEventType } from "../kernel/index.js";

/** What the platform saw of a press on a list popup's trigger. */
export interface ListTriggerPress {
	/** `mousedown` for a pointer press, `click` for one without a pointer (a key, a program). */
	readonly press: "mousedown" | "click";
	/** Whether the pressed element is the trigger the popup is anchored to. */
	readonly isAnchor: boolean;
}

/**
 * The open state a press on a list popup's trigger asks for, given how the popup opened
 * (`openEventType`). Read when the press starts.
 */
export function listPressOpen(
	open: boolean,
	isAnchor: boolean,
	openEventType: InteractionEventType | undefined,
	press: ListTriggerPress["press"],
): boolean {
	// A closed popup, or one another element anchors, opens.
	if (!open || !isAnchor) {
		return true;
	}
	// A popup whose opening is unknown, or that a press opened, closes.
	if (openEventType === undefined || openEventType === "click" || openEventType === "mousedown") {
		return false;
	}
	// A key opened it: a click (a keyboard or programmatic press) closes it, a mousedown doesn't.
	if (openEventType === "keydown" || openEventType === "keyup") {
		return press !== "click";
	}
	// Opened otherwise (hovering): stays open.
	return true;
}
