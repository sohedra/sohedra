// Whether a press outside a combobox's popup is the combobox's own: on one of its controls outside the
// popup (the trigger, the clear button, the chips or the input group), which keep it open.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { LynxTypes } from "../../foundation/kernel/index.js";
import { isTriggerPress } from "../../foundation/list/index.js";

/** Whether a press on `target` is one on the combobox's own controls outside its popup, or began on its trigger. */
export function isComboboxOwnPress(
	combobox: ComboboxStore<LynxTypes>,
	target: LynxElement | null,
): boolean {
	if (isTriggerPress(combobox.popup)) return true;
	const { trigger, clear, chips, inputGroup, input } = combobox.elements;
	return [trigger, clear, chips, inputGroup, input].some(
		(element) => element?.contains(target) ?? false,
	);
}
