// Where focus goes when a popup opens, where it returns when the popup closes, and when it stays
// put: rules over facts the platform measures (what is focusable, connected or focused).

import type { PointerType, InteractionType } from "../kernel/index.js";
import { REASONS } from "../kernel/kernel-reasons.js";

/** Where a focus option points: nowhere (`false`), the default target (`true`) or an element. */
export type FocusChoice<E> = boolean | E;

/**
 * The choice a focus option's value makes: `undefined` or `false` moves no focus, an element is
 * the target, and any other value (`true`, `null`, a value that is no element) the default.
 * `element` is the value when the platform takes it for an element it can focus.
 */
export function focusChoice<E>(value: unknown, element: E | null): FocusChoice<E> {
	if (value === undefined || value === false) {
		return false;
	}
	return element ?? true;
}

/** What the platform read of the event that closed a popup. */
export interface ClosingEvent {
	/** The event's kind: a key, a focus move, a pointer, a touch, a mouse event, or another. */
	readonly kind: "keyboard" | "focus" | "pointer" | "touch" | "mouse" | "other";
	/** A pointer event's pointer type. */
	readonly pointerType?: PointerType;
	/** A pointer event no pointer made: a screen reader's or the keyboard's synthesised press. */
	readonly virtualClick?: boolean;
	/** A mouse event's click count: 0 when the keyboard made the click. */
	readonly clickCount?: number;
	/** The input the user last used while the popup was open. */
	readonly lastInteractionType: InteractionType;
}

/** The input that closed a popup: whether the returned focus shows its focus ring follows it. */
export function closeInputType(facts: ClosingEvent): InteractionType {
	const last = facts.lastInteractionType;
	switch (facts.kind) {
		case "keyboard":
			return "keyboard";
		case "focus":
			return last || "keyboard";
		case "pointer":
			return facts.pointerType || (facts.virtualClick ? "keyboard" : last || "mouse");
		case "touch":
			return "touch";
		case "mouse":
			return last || (facts.clickCount === 0 ? "keyboard" : "mouse");
		default:
			return "";
	}
}

/** What the platform read of an open change, for whether the close returns focus. */
export interface FocusReturnChange {
	/** Whether a close already moves focus itself (a guard took it, focus moved out). */
	readonly suppressed: boolean;
	readonly reason: string;
	/** The change's trigger is a focus guard. */
	readonly fromFocusGuard: boolean;
	/** The change's event is the pointer leaving (`mouseleave`). */
	readonly pointerLeft: boolean;
	/** The popup closed as a popup nested in it was pressed outside. */
	readonly nested: boolean;
	/** A screen reader or the keyboard made the press. */
	readonly virtualPress: boolean;
	/** Whether focusing can keep the page from scrolling; read only for an outside press. */
	readonly preventScrollSupported: () => boolean;
}

/**
 * Whether the popup's close skips returning focus after this open change. A focus guard moves
 * focus itself and a hover-out never returns it. An outside press returns it only where focusing
 * can't scroll the page, unless the press was nested or virtual. Other changes keep `suppressed`.
 */
export function suppressesReturnFocus(facts: FocusReturnChange): boolean {
	if (facts.reason === REASONS.outsidePress) {
		return !facts.nested && !facts.virtualPress && !facts.preventScrollSupported();
	}
	if (
		(facts.reason === REASONS.focusOut && facts.fromFocusGuard) ||
		(facts.reason === REASONS.triggerHover && facts.pointerLeft)
	) {
		return true;
	}
	return facts.suppressed;
}

/**
 * The element to remember as focused before a popup opened. A press can leave a button without
 * focus in some browsers: the anchor stands in then, unless the open was programmatic.
 */
export function focusedBeforeOpen<E>(facts: {
	/** The open came from code, not from the user. */
	readonly programmatic: boolean;
	readonly anchor: E | null;
	/** The focused element, `null` for none or the document's body. */
	readonly focused: E | null;
}): E | null {
	return !facts.programmatic && facts.anchor != null && facts.focused == null
		? facts.anchor
		: facts.focused;
}

/**
 * The element focus goes to when a popup opens, or `null` to leave it: no focus is chosen, focus
 * is already inside the popup, or a newer focus request (a list's highlighted item) wins.
 */
export function initialFocusTarget<E>(facts: {
	readonly choice: FocusChoice<E>;
	readonly focusedInside: boolean;
	readonly newerRequest: boolean;
	/** The popup's first tabbable element, else the popup. */
	readonly fallback: () => E;
}): E | null {
	if (facts.choice === false || facts.focusedInside || facts.newerRequest) {
		return null;
	}
	return facts.choice === true ? facts.fallback() : facts.choice;
}

/**
 * The element focus returns to when a popup closes. The default is the anchor, or the element
 * focused before the open for a programmatic one (each only while in the document), else the
 * newest element focused before a popup opened.
 */
export function returnFocusTarget<E>(facts: {
	readonly choice: FocusChoice<E>;
	/** The open was programmatic: the element focused before it comes first. */
	readonly preferPrevious: boolean;
	readonly anchor: E | null;
	/** The element focused before the open, `null` for none or the document's body. */
	readonly previous: E | null;
	readonly history: () => E | null;
}): E | null {
	if (facts.choice === false) {
		return null;
	}
	if (facts.choice !== true) {
		return facts.choice;
	}
	const preferred = facts.preferPrevious
		? facts.previous || facts.anchor
		: facts.anchor || facts.previous;
	return preferred || facts.history();
}

/** Where focus is when a popup returns it. */
export interface FocusPlace {
	/** Focus is on the document's body (lost). */
	readonly onBody: boolean;
	/** Focus is inside the popup (or its tree). */
	readonly inside: boolean;
}

/** Whether focus moved elsewhere after the popup opened: a return then leaves it there. */
export function focusMovedAway(facts: FocusPlace): boolean {
	return !facts.onBody && !facts.inside;
}

/**
 * Whether focus returns to its target when a popup closes: not when re-armed in the same update
 * (`cancelled`), suppressed, or once focus moved elsewhere (unless the target was chosen
 * explicitly or already holds focus).
 */
export function returnsFocus(
	facts: FocusPlace & {
		readonly cancelled: boolean;
		readonly suppressed: boolean;
		/** The return target came from the option (a function or an element). */
		readonly explicit: boolean;
		readonly onTarget: boolean;
	},
): boolean {
	if (facts.cancelled || facts.suppressed) {
		return false;
	}
	return facts.explicit || facts.onTarget || !focusMovedAway(facts);
}

/**
 * Whether focus goes on to the newest element focused before a popup opened that can take it: the
 * target took no focus because it is hidden, and focus didn't move on since the close.
 */
export function returnsToHistory(
	facts: FocusPlace & { readonly targetTookFocus: boolean; readonly targetVisible: boolean },
): boolean {
	return !facts.targetTookFocus && !facts.targetVisible && !focusMovedAway(facts);
}
