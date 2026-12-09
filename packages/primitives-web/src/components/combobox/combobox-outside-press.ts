// Where an outside press on the web landed for a combobox: on one of its own controls outside the
// popup (the trigger, the clear button, the chips or the input group), which keep it open.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

import { contains, getTarget, type WebTypes } from "../../foundation/kernel/index.js";

/** Whether `event` landed on one of the combobox's own controls outside its popup. */
export function isComboboxOwnPress(
	combobox: ComboboxStore<WebTypes>,
	event: MouseEvent | PointerEvent | TouchEvent,
): boolean {
	const target = getTarget(event) as Element | null;
	const { trigger, clear, chips, inputGroup } = combobox.elements;
	return [trigger, clear, chips, inputGroup].some((element) => contains(element, target));
}
