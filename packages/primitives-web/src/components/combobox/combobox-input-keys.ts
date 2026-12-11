// Combobox.Input's keys on the web: core names what a key does; this moves the caret, focuses the
// last chip and clicks the highlighted item.
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";

import {
	createChangeEventDetails,
	getKeyInput,
	isHTMLElement,
	stopEvent,
	userAgent,
} from "../../foundation/kernel/index.js";
import { readMove } from "../../foundation/move/index.js";
import type { Combobox, ComboboxInputKeyFacts } from "./combobox-types.js";

/**
 * Clicks the highlighted item for the key `event`, which the item reports its selection with.
 */
export function clickHighlightedItem(
	combobox: Combobox,
	index: number,
	event: KeyboardEvent,
): void {
	const item = combobox.collection.elementAt(index);
	if (isHTMLElement(item)) {
		combobox.itemPress.keySelecting(event);
		item.click();
		combobox.itemPress.keySelecting(null);
	}
}

/** Clears the highlight and the selected index (typing, removing a chip). */
export function clearHighlight(combobox: Combobox, event: Event): void {
	combobox.setIndices({ activeIndex: null, selectedIndex: null, event });
}

// Home and End move the caret, and scroll the text to it.
function moveCaret(input: HTMLInputElement, end: boolean, rtl: boolean): void {
	// Firefox puts the logical start of a right-to-left value at its end.
	const toLength = end !== (userAgent.engine.gecko && rtl);
	const cursor = toLength ? input.value.length : 0;
	input.setSelectionRange(cursor, cursor);
	const scrollAmount = input.scrollWidth - input.clientWidth;
	input.scrollLeft = end ? (rtl ? -scrollAmount : scrollAmount) : 0;
}

/** A key went down on Combobox.Input, after the list navigation's keys. */
export function comboboxInputKeyDown(
	combobox: Combobox,
	event: KeyboardEvent & { currentTarget: HTMLInputElement },
	facts: ComboboxInputKeyFacts,
): void {
	untrack(() => inputKeyDown(combobox, event, facts));
}

function inputKeyDown(
	combobox: Combobox,
	event: KeyboardEvent & { currentTarget: HTMLInputElement },
	facts: ComboboxInputKeyFacts,
): void {
	const input = event.currentTarget;
	const chips = facts.chips;
	const editing = combobox.inputEditing;
	const key = getKeyInput(event);
	const text = {
		disabled: facts.disabled,
		chips: chips === null ? null : chips.size,
		hasText: input.value !== "",
		caretAtStart: (input.selectionStart ?? 0) === 0,
		rtl: facts.rtl,
	};
	const move = readMove(event);
	if (move !== null) {
		const action = editing.move(move, text);
		if (action === "caret") {
			stopEvent(event);
			moveCaret(input, move.move === "last", facts.rtl);
		} else if (action === "to-chips") {
			event.preventDefault();
			const last = chips?.elementAt(chips.size - 1);
			if (isHTMLElement(last)) {
				last.focus();
			}
		}
		return;
	}
	if (event.key === "Escape") {
		if (editing.escape(key, text, event)) {
			event.stopPropagation();
		}
		return;
	}
	if (event.key === "Backspace") {
		editing.erase(key, text, event);
		return;
	}
	const press =
		event.key === "Enter"
			? editing.enter(key, text)
			: event.key === " "
				? editing.space(key, text)
				: "ignore";
	if (press === "block") {
		stopEvent(event);
	} else if (press === "close") {
		combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
	} else if (press === "select") {
		stopEvent(event);
		const activeIndex = combobox.activeIndex;
		if (activeIndex !== null) {
			clickHighlightedItem(combobox, activeIndex, event);
		}
	}
}
