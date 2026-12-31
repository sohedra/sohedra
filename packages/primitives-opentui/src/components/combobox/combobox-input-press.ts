import type { MouseEvent, Renderable } from "@opentui/core";
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { elementOf } from "@sohedra/svelte-opentui";

import { isOnInner, isPressable } from "../../foundation/button/index.js";
import { isTextField, type OpenTUITypes } from "../../foundation/kernel/index.js";
import { chipBoxes } from "./combobox-marks.js";

/**
 * Whether `box` is a control, the combobox's own or the app's, also while it is disabled. A chip is none, nor
 * a scrollbox around the chips, which also take focus.
 */
function isControl(box: Renderable): boolean {
	const element = elementOf(box);
	if (isPressable(box) || (element && isTextField(element))) return true;
	const isScrollBox = "scrollChildIntoView" in box;
	return box.focusable && !isScrollBox && !(element && chipBoxes.has(element));
}

/** A press on a part around the input: focuses the input and, with `openOnInputClick`, opens the popup. */
export function pressAroundInput(
	combobox: ComboboxStore<OpenTUITypes>,
	event: MouseEvent & { readonly sohedraHandlerPrevented?: boolean },
): void {
	const { input, chips } = combobox.elements;
	// What was pressed in the box may have prevented it.
	if (event.button !== 0 || event.sohedraHandlerPrevented) return;
	// The chips have heard a press in them before the group around them does.
	const isOfChips =
		chips?.renderable !== event.currentTarget && chips?.contains(elementOf(event.target));
	if (isOfChips || isOnInner(event, isControl)) return;
	event.preventDefault();
	combobox.inputEditing.pressAround(event, () => {
		if (input) {
			input.focus();
		}
	});
}
