// The decisions every popup shares, as pure functions: facts in, outcome out. No state, no Svelte
// and no platform, so any thread can import them.

import { type InteractionEventType, REASONS } from "../kernel/index.js";
import type { InstantType, InteractionType } from "./popup-types.js";

/** Whether an event of this type is a press or a key. */
export function isClickLikeEventType(type: InteractionEventType | undefined): boolean {
	return type === "click" || type === "mousedown" || type === "keydown" || type === "keyup";
}

/**
 * The open state a trigger press asks for: opens a closed popup or one owned by another
 * trigger (`isAnchor` false); on the owning trigger, closes it, unless
 * `stickIfOpen` and it was opened by something other than a press or a key (a hover).
 */
export function pressOpenState(
	open: boolean,
	isAnchor: boolean,
	openEventType: InteractionEventType | undefined,
	stickIfOpen: boolean,
): boolean {
	if (!open || !isAnchor) {
		return true;
	}
	if (openEventType !== undefined && stickIfOpen) {
		return !isClickLikeEventType(openEventType);
	}
	return false;
}

/**
 * Whether a close request is dropped before `onOpenChange` hears of it: the popup is closed, and
 * so is the last request since the app last changed `open` (`requested`). Under a bound `open`
 * the app hasn't applied yet, the request still counts, so its close is reported.
 */
export function dropsClose(next: boolean, open: boolean, requested: boolean): boolean {
	return !next && !open && !requested;
}

/**
 * Whether an open request names a trigger other than the one the popup belongs to. A request
 * without a trigger names none.
 */
export function namesOtherTrigger(requestedId: string | null, activeId: string | null): boolean {
	return requestedId !== null && requestedId !== activeId;
}

/**
 * Whether the popup moved to another trigger: the active trigger changed from one element to
 * another while the popup is open. `previous` is the last trigger it was anchored to, kept while
 * it had none.
 */
export function movesToOtherTrigger(
	previous: object | null,
	current: object | null,
	open: boolean,
): boolean {
	return previous !== null && current !== null && current !== previous && open;
}

/**
 * Whether an accepted change keeps the recorded open event: only an opening of an open popup,
 * not by a press or a key, from its own trigger. A hover onto another trigger (`triggerChanged`)
 * is a new opening, and a close forgets the event.
 */
export function keepsOpenEvent(
	next: boolean,
	wasOpen: boolean,
	eventType: InteractionEventType | undefined,
	triggerChanged = false,
): boolean {
	return next && wasOpen && !triggerChanged && !isClickLikeEventType(eventType);
}

/**
 * The instant type an accepted open change implies for a popup its triggers open by hovering or
 * focusing them: `focus` for a focus opening, `dismiss` for a close by a trigger press or
 * Escape, none for a hover change, else `current`.
 */
export function hoverOpenInstantType(
	open: boolean,
	reason: string | null,
	current: InstantType,
): InstantType {
	if (open && reason === REASONS.triggerFocus) {
		return "focus";
	}
	if (!open && (reason === REASONS.triggerPress || reason === REASONS.escapeKey)) {
		return "dismiss";
	}
	return reason === REASONS.triggerHover ? undefined : current;
}

/**
 * The instant type an accepted open change implies for a popup that opens on press: `click` for a
 * press on its trigger or an item without a pointer gesture (`keyboardClick`), or an arrow key that
 * opens it; `dismiss` for a close by Escape, an arrow key or no reason; else none.
 */
export function pressOpenInstantType(
	open: boolean,
	reason: string | null,
	keyboardClick: boolean,
): InstantType {
	const press = reason === REASONS.triggerPress || reason === REASONS.itemPress;
	if ((press && keyboardClick) || (open && reason === REASONS.listNavigation)) {
		return "click";
	}
	if (
		!open &&
		(reason === REASONS.escapeKey || reason === REASONS.listNavigation || reason == null)
	) {
		return "dismiss";
	}
	return undefined;
}

/**
 * Whether a popup's default initial focus is the popup itself, from its row's `initialFocus`:
 * always (`popup`), or when a touch opened it (`popup-on-touch`), so the virtual keyboard stays
 * closed. Otherwise focus goes to its first tabbable element.
 */
export function opensPopupFirst(
	initialFocus: "popup" | "popup-on-touch" | undefined,
	interactionType: InteractionType,
): boolean {
	return (
		initialFocus === "popup" || (initialFocus === "popup-on-touch" && interactionType === "touch")
	);
}

/**
 * Whether the popup is in an opening its store has not heard of yet: open now, closed when the
 * store last heard of it (`heardOpen`). Such an opening starts with no instant type: what is
 * stored belongs to an earlier opening or to the close before it.
 */
export function opensUnheard(open: boolean, heardOpen: boolean): boolean {
	return open && !heardOpen;
}

/**
 * Whether the popup closed without its store hearing of it: closed now, open when the store
 * last heard (`heardOpen`). Such a close came from outside (a bound `open`), so no open-change
 * event told the popup's interactions.
 */
export function closesUnheard(open: boolean, heardOpen: boolean): boolean {
	return !open && heardOpen;
}

/**
 * The open values a popup store's watch still has to follow, in order, from the one it `followed`
 * last and the one it `heardOpen`: normally `open`, once. When a request and the app cancelled
 * each other out in one update, the heard change is followed first, then the one back.
 */
export function openValuesToFollow(
	open: boolean,
	heardOpen: boolean,
	followed: boolean | undefined,
): readonly boolean[] {
	if (open !== followed) {
		return [open];
	}
	return heardOpen === open ? [] : [heardOpen, open];
}

/**
 * The instant type the parts render from the stored one: none in an opening the store has not
 * heard of yet (a bound `open` set from outside, until the store hears of it), none in such a close
 * unless a hover rule keeps it (`keepsOnOutsideClose`), and `trigger-change` only means something
 * while open, so a closing popup never reports it.
 */
export function visibleInstantType(
	stored: InstantType,
	open: boolean,
	heardOpen: boolean = open,
	{ keepsOnOutsideClose = true }: { readonly keepsOnOutsideClose?: boolean } = {},
): InstantType {
	if (opensUnheard(open, heardOpen)) {
		return undefined;
	}
	if (!keepsOnOutsideClose && closesUnheard(open, heardOpen)) {
		return undefined;
	}
	return stored === "trigger-change" && !open ? undefined : stored;
}

/**
 * Whether a closed popup is waiting for its exit animations before unmounting: closed, still
 * mounted, and not kept by `preventUnmountOnClose()`.
 */
export function awaitsUnmount(open: boolean, mounted: boolean, preventUnmount: boolean): boolean {
	return !open && mounted && !preventUnmount;
}

/**
 * Whether a popup is nested in another popup, from its nearest popup-tree node and the dialog it
 * is in. A dialog is a node of the tree but not a popup: a popup right under a dialog's node is
 * nested only when that dialog is.
 */
export function isNestedInPopup(
	parentNodeId: string | null,
	dialog: { readonly nodeId: string | undefined; readonly nested: boolean } | null,
): boolean {
	if (parentNodeId == null) {
		return false;
	}
	return dialog != null && parentNodeId === dialog.nodeId ? dialog.nested : true;
}

/** Whether an accepted change drops the payload: an opening no trigger owns, if the row says so. */
export function dropsPayload(
	payloadWithoutTrigger: "drop" | undefined,
	next: boolean,
	activeTriggerId: string | null,
): boolean {
	return next && payloadWithoutTrigger === "drop" && activeTriggerId == null;
}
