// Escape on a popup, its trigger or the page: the handlers every side of dismissal shares.

import type { EscapeOutcome } from "@sohedra/primitives-core/foundation/dismiss";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";

import type { WebTypes } from "../kernel/index.js";

// Events whose propagation a dismissal stopped, so other popups' document listeners (beside
// Svelte's delegation root) skip them; each also reads `cancelBubble`. Module-level: one event is
// seen by every popup on the page.
const stoppedEvents = new WeakSet<Event>();

function isLiveEscape(event: KeyboardEvent): boolean {
	return !stoppedEvents.has(event) && !event.cancelBubble && event.key === "Escape";
}

function isComposing(event: KeyboardEvent): boolean {
	return event.isComposing || event.keyCode === 229;
}

function applyOutcome(event: KeyboardEvent, outcome: EscapeOutcome | null): void {
	if (!outcome) {
		return;
	}
	if (outcome.preventDefault) {
		event.preventDefault();
	}
	if (outcome.stopPropagation) {
		event.stopPropagation();
		stoppedEvents.add(event);
	}
}

/** Escape on the popup or a trigger: closes the popup unless something else owns the key. */
export function closeOnEscape(popup: PopupView<WebTypes>, event: KeyboardEvent): void {
	if (isLiveEscape(event)) {
		applyOutcome(event, popup.dismiss.escape(event, isComposing(event)));
	}
}

/**
 * An Escape on its way to the page, in the capture phase: the popup claims it for its layer, so
 * only the popup opened last answers it there.
 */
export function claimPageEscape(popup: PopupView<WebTypes>, event: KeyboardEvent): void {
	if (event.key === "Escape") {
		popup.dismiss.claimEscape(event);
	}
}

/** Escape that reached the page: closes the popup when it is the highest layer that claimed it. */
export function closeOnPageEscape(popup: PopupView<WebTypes>, event: KeyboardEvent): void {
	if (isLiveEscape(event)) {
		applyOutcome(event, popup.dismiss.pageEscape(event, isComposing(event)));
	}
}
