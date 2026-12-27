// Where a press outside landed for a combobox: on one of its own controls outside the popup (the
// trigger, the clear button, the chips or the input group), which keep it open.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { LynxElement } from "@sohedra/svelte-lynx";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** Whether a press on `target` landed on one of the combobox's own controls outside its popup. */
export function isComboboxOwnPress(
	combobox: ComboboxStore<LynxTypes>,
	target: LynxElement | null,
): boolean {
	const { trigger, clear, chips, inputGroup, input } = combobox.elements;
	return [trigger, clear, chips, inputGroup, input].some(
		(element) => element?.contains(target) ?? false,
	);
}
