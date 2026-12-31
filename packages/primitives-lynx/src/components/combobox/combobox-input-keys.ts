// Combobox.Input's keys: core names what a key does; this focuses the last chip and presses the
// highlighted item.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../../foundation/button/index.js";
import { takeFieldKey } from "../../foundation/filter/index.js";
import {
	keyFactsOf,
	lynxPlatform,
	type LynxTypes,
	takeKey,
} from "../../foundation/kernel/index.js";
import { pressItem } from "../../foundation/list/index.js";
import { readMove } from "../../foundation/move/index.js";
import type { ComboboxInputKeyFacts } from "./combobox-types.js";

/** Presses the highlighted item for the key `event`. */
export function pressHighlighted(combobox: ComboboxStore<LynxTypes>, event: LynxEvent): void {
	const index = combobox.activeIndex;
	const item = index === null ? null : combobox.collection.elementAt(index);
	if (!item) return;
	pressItem(
		item, // Boundary: the keyboard's confirm key presses as Enter does, with an event of its own.
		event as PressEvent,
	);
}

/** A key went down on Combobox.Input, after the list navigation's keys. Returns whether that was all it does. */
export function comboboxInputKeyDown(
	combobox: ComboboxStore<LynxTypes>,
	event: LynxKeyEvent,
	facts: ComboboxInputKeyFacts,
): boolean {
	takeFieldKey(event);
	const editing = combobox.inputEditing;
	const key = keyFactsOf(event);
	const { chips } = facts;
	const text = { ...facts, chips: chips === null ? null : chips.size };
	const move = readMove(event);
	if (move !== null) {
		const last = chips?.elementAt(chips.size - 1);
		if (last && editing.move(move, text) === "to-chips") {
			lynxPlatform.focus.focus(last);
		}
		return false;
	}
	if (key.key === "Escape") {
		if (editing.escape(key, text, event)) {
			takeKey(event);
		}
		return false;
	}
	if (key.key === "Backspace") {
		editing.erase(key, text, event);
		return false;
	}
	const press =
		key.key === "Enter"
			? editing.enter(key, text)
			: key.key === " "
				? editing.space(key, text)
				: "ignore";
	// A held key chooses once, as on a button, and a held Enter goes on to submit no form.
	if (event.repeat && (press !== "ignore" || key.key === "Enter")) return true;
	if (press === "close") {
		combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
	}
	if (press === "close" || press === "ignore") return false;
	if (press === "select") {
		pressHighlighted(combobox, event);
	}
	return true;
}
