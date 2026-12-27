// Combobox.Input's keys: core names what a key does; this presses the highlighted item.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../../foundation/button/index.js";
import { keyFactsOf, type LynxTypes } from "../../foundation/kernel/index.js";
import { pressItem } from "../../foundation/list/index.js";
import { readMove } from "../../foundation/move/index.js";
import type { ComboboxInputKeyFacts } from "./combobox-types.js";

/** Presses the highlighted item for the key `event`, which the item reports its selection with. */
export function pressHighlighted(combobox: ComboboxStore<LynxTypes>, event: LynxEvent): void {
	const index = combobox.activeIndex;
	const item = index === null ? null : combobox.collection.elementAt(index);
	if (!item) return;
	combobox.itemPress.keySelecting(event);
	pressItem(
		item, // Boundary: the keyboard's confirm key presses as Enter does, with an event of its own.
		event as PressEvent,
	);
	combobox.itemPress.keySelecting(null);
}

/** A key went down on Combobox.Input, after the list navigation's keys. */
export function comboboxInputKeyDown(
	combobox: ComboboxStore<LynxTypes>,
	event: LynxKeyEvent,
	facts: ComboboxInputKeyFacts,
): void {
	const editing = combobox.inputEditing;
	const key = keyFactsOf(event);
	const text = { ...facts, chips: null };
	const move = readMove(event);
	if (move !== null) {
		return;
	}
	if (key.key === "Escape") {
		editing.escape(key, text, event);
		return;
	}
	const press =
		key.key === "Enter"
			? editing.enter(key, text)
			: key.key === " "
				? editing.space(key, text)
				: "ignore";
	if (press === "close") {
		combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
	} else if (press !== "ignore") {
		if (press === "select") pressHighlighted(combobox, event);
	}
}
