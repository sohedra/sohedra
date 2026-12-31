// Combobox.Input's keys: core names what a key does; this moves the caret, focuses
// the last chip and presses the highlighted item.
import type { InputRenderable, KeyEvent } from "@opentui/core";
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";

import type { PressEvent } from "../../foundation/button/index.js";
import { keyFactsOf, type OpenTUITypes } from "../../foundation/kernel/index.js";
import { pressItem } from "../../foundation/list/index.js";
import { readMove } from "../../foundation/move/index.js";
import type { ComboboxInputKeyFacts } from "./combobox-types.js";

/** Presses the highlighted item for the key `event`, which the item reports its selection with. */
function pressHighlighted(combobox: ComboboxStore<OpenTUITypes>, event: PressEvent): void {
	const index = combobox.activeIndex;
	const item = index === null ? null : combobox.collection.elementAt(index);
	if (!item) return;
	combobox.itemPress.keySelecting(event);
	pressItem(item, event);
	combobox.itemPress.keySelecting(null);
}

function stop(event: KeyEvent): void {
	event.preventDefault();
	event.stopPropagation();
}

/** Home and End, which the list left: OpenTUI's input has them too, but the list's keys come first. */
function moveCaret(input: InputRenderable, end: boolean): void {
	input.cursorOffset = end ? input.value.length : 0;
}

/** A key went down on Combobox.Input, after the list navigation's keys. */
export function comboboxInputKeyDown(
	combobox: ComboboxStore<OpenTUITypes>,
	event: KeyEvent,
	facts: ComboboxInputKeyFacts,
): void {
	const editing = combobox.inputEditing;
	const key = keyFactsOf(event);
	const { chips } = facts;
	const text = { ...facts, chips: chips === null ? null : chips.size };
	const move = readMove(event);
	if (move !== null) {
		const action = editing.move(move, text);
		if (action === "ignore") return;
		stop(event);
		if (action === "caret") {
			moveCaret(facts.input, move.move === "last");
		} else {
			chips?.elementAt(chips.size - 1)?.focus();
		}
		return;
	}
	if (key.key === "Escape") {
		if (editing.escape(key, text, event)) {
			event.stopPropagation();
		}
		return;
	}
	if (key.key === "Backspace") {
		editing.erase(key, text, event);
		return;
	}
	const press =
		key.key === "Enter"
			? editing.enter(key, text)
			: key.key === " "
				? editing.space(key, text)
				: "ignore";
	// A held key chooses once, as on a button, and a held Enter goes on to submit no form.
	if (event.repeated && (press !== "ignore" || key.key === "Enter")) {
		stop(event);
		return;
	}
	if (press === "close") {
		combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
	} else if (press !== "ignore") {
		stop(event);
		if (press === "select") {
			pressHighlighted(combobox, event);
		}
	}
}
