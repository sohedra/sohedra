// Combobox.Input's keys on the web: Home and End move the caret, Escape on a closed combobox clears
// it, Backspace and the arrow before the caret reach the chips, Space in an empty input and Enter
// select the highlighted item (Enter with none closes, letting a form submit).
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { CollectionStore } from "@sohedra/primitives-core/foundation/collection";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { untrack } from "svelte";

import {
	createChangeEventDetails,
	isHTMLElement,
	stopEvent,
	userAgent,
	type WebTypes,
} from "../../foundation/kernel/index.js";

type Combobox = ComboboxStore<WebTypes>;

/** What a key on the input reads beside the combobox. */
export interface ComboboxInputKeyFacts {
	/** Combobox.Chips' chips, when the input is inside them. */
	readonly chips: CollectionStore<WebTypes> | null;
	/** Whether the input ignores user interaction. */
	readonly disabled: boolean;
	/** Whether the text runs right to left. */
	readonly rtl: boolean;
}

/** The arrow key that moves from the input's start to the last chip. */
export function previousChipKey(rtl: boolean): string {
	return rtl ? "ArrowRight" : "ArrowLeft";
}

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
	if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) {
		return;
	}
	const open = combobox.popup.open;
	if (facts.disabled || !combobox.interactive) {
		// Browsing can highlight an item, and Enter there must not submit the form.
		if (combobox.readOnly && event.key === "Enter" && open && combobox.activeIndex !== null) {
			stopEvent(event);
		}
		return;
	}
	const input = event.currentTarget;
	if (event.key === "Home" || event.key === "End") {
		stopEvent(event);
		moveCaret(input, event.key === "End", facts.rtl);
		return;
	}
	const selected = combobox.selection.current;
	if (!combobox.popup.mounted && event.key === "Escape") {
		const multiple = combobox.mode === "multiple";
		const isClear = multiple && Array.isArray(selected) ? selected.length === 0 : selected === null;
		const details = createChangeEventDetails(REASONS.escapeKey, event);
		combobox.steps.setInputValue("", details);
		combobox.setSelectedValue(multiple ? [] : null, details);
		if (!isClear && !combobox.inline && !details.isPropagationAllowed) {
			event.stopPropagation();
		}
		return;
	}
	const chips = facts.chips;
	const hasChips = chips !== null && Array.isArray(selected) && selected.length > 0;
	if (hasChips && event.key === "Backspace" && input.value === "") {
		const rendered = chips.size;
		const removal = rendered > 0 ? rendered - 1 : selected.length - 1;
		// The removed value may be the highlighted item.
		clearHighlight(combobox, event);
		combobox.setSelectedValue(
			selected.filter((_, index) => index !== removal),
			createChangeEventDetails(REASONS.none, event),
		);
		return;
	}
	if (
		hasChips &&
		event.key === previousChipKey(facts.rtl) &&
		(input.selectionStart ?? 0) === 0 &&
		chips.size > 0
	) {
		event.preventDefault();
		const last = chips.elementAt(chips.size - 1);
		if (isHTMLElement(last)) {
			last.focus();
		}
	}
	// An input method composition's key.
	if (event.keyCode === 229) {
		return;
	}
	// Space types into a non-empty input, and otherwise selects the highlighted item.
	if (event.key === " " && open && input.value === "") {
		stopEvent(event);
		const activeIndex = combobox.activeIndex;
		if (activeIndex !== null) {
			clickHighlightedItem(combobox, activeIndex, event);
		}
		return;
	}
	if (event.key === "Enter" && open) {
		const activeIndex = combobox.activeIndex;
		if (activeIndex === null) {
			// Nothing highlighted: the form may submit.
			if (!combobox.inline) {
				combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
			}
			return;
		}
		stopEvent(event);
		clickHighlightedItem(combobox, activeIndex, event);
	}
}
