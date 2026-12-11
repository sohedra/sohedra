import { isCrossAxisOpenKey, isMainAxisKey } from "../collection/collection-rules.js";
import type { KeyFacts } from "../kernel/index.js";
import type { FilterKeyAction, FilterKeyFacts } from "./filter-types.js";

/** What a key does while a filter input owns the keyboard. */
export function filterKeyAction(input: KeyFacts, facts: FilterKeyFacts): FilterKeyAction {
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
export function isTypingKey(input: KeyFacts): boolean {
	return (
		input.key.length === 1 && input.key !== " " && !input.ctrlKey && !input.metaKey && !input.altKey
	);
}
