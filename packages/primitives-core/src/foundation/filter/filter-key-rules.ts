import { isCrossAxisOpenKey, isMainAxisKey } from "../collection/collection-rules.js";
import type { ListOrientation } from "../collection/index.js";
import type { KeyInput } from "../kernel/index.js";

/** What a key does while a filter input owns the keyboard. */
export type FilterKeyAction =
	/** Native text editing in the input; list navigation and the keys of parents stay out of it. */
	| "edit"
	/** The list's navigation handles the key. */
	| "navigate"
	/** A vertical arrow enters a horizontal list from the input. */
	| "enter-list"
	/** The highlighted item handles the key, which opens or closes its submenu. */
	| "submenu"
	/** The highlighted item is activated. */
	| "activate"
	/** The key does nothing, not even its default action. */
	| "block"
	/** The popup closes and focus returns to where it came from. */
	| "close"
	/** The key belongs to an input method's composition or leaves the popup (Tab). */
	| "ignore";

/** What a filter's key table reads besides the key. */
export interface FilterKeyFacts {
	/** The axes the list's arrows move along. */
	readonly orientation: ListOrientation;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
	/** Whether an item is highlighted. */
	readonly hasHighlight: boolean;
	/** Whether the highlighted item opens a submenu. */
	readonly highlightOpensSubmenu: boolean;
	/** Whether the input has text. */
	readonly hasText: boolean;
	/** Whether the caret is at the start of the text; a list that leaves it unset ignores the caret. */
	readonly caretAtStart?: boolean | undefined;
	/** Whether the caret is at the end of the text. */
	readonly caretAtEnd?: boolean | undefined;
}

/** What a key does while a filter input owns the keyboard. */
export function filterKeyAction(input: KeyInput, facts: FilterKeyFacts): FilterKeyAction {
	const { orientation, rtl, hasHighlight, highlightOpensSubmenu, hasText } = facts;
	const { key } = input;
	// Enter that commits a composition belongs to the input, not the list.
	if (input.composing) {
		return "ignore";
	}
	if (key === "Tab") {
		return input.shiftKey ? "close" : "ignore";
	}
	// Without a highlighted item, Enter must not submit a surrounding form.
	if (key === "Enter") {
		return hasHighlight ? "activate" : "block";
	}
	const isArrow = key.startsWith("Arrow");
	const isBoundary = key === "Home" || key === "End";
	// Modified arrows and boundary keys edit the text (extend the selection, move by word).
	if (input.shiftKey || input.ctrlKey || input.altKey || input.metaKey) {
		return isArrow || isBoundary || key.length === 1 ? "edit" : "navigate";
	}
	// Space types into a non-empty input, and otherwise acts on the highlighted item.
	if (key === " " && !hasText) {
		return hasHighlight ? "activate" : "block";
	}
	if (key.length === 1) {
		return "edit";
	}
	// Home and End move the caret while there is text, else jump to the list's ends.
	if (isBoundary) {
		return hasHighlight && !hasText ? "navigate" : "edit";
	}
	if (!isArrow) {
		return "navigate";
	}
	if (isMainAxisKey(key, orientation)) {
		return orientation === "horizontal" && !hasHighlight && hasText ? "edit" : "navigate";
	}
	// Only the cross-axis arrows are left: each opens or closes a submenu.
	if (orientation === "vertical" && facts.caretAtStart !== undefined) {
		const atBoundary = isCrossAxisOpenKey(key, orientation, rtl)
			? facts.caretAtEnd
			: facts.caretAtStart;
		if (hasText && !atBoundary) {
			return "edit";
		}
		return highlightOpensSubmenu ? "submenu" : "navigate";
	}
	if (highlightOpensSubmenu) {
		return "submenu";
	}
	if (orientation === "horizontal" && !hasHighlight) {
		return "enter-list";
	}
	// On an empty input they fall through, so they can still close a submenu.
	return hasText ? "edit" : "navigate";
}

/** Whether a key types a character, which belongs in the filter input. */
export function isTypingKey(input: KeyInput): boolean {
	return (
		input.key.length === 1 && input.key !== " " && !input.ctrlKey && !input.metaKey && !input.altKey
	);
}
