// Where a press outside landed for a combobox: on one of its own controls outside the popup (the
// trigger, the clear button, the chips or the input group), which keep it open.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** Whether a press on `target` landed on one of the combobox's own controls outside its popup. */
export function isComboboxOwnPress(
	combobox: ComboboxStore<OpenTUITypes>,
	target: OpenTUIElement | null,
): boolean {
	const { trigger, clear, chips, inputGroup, input } = combobox.elements;
	return [trigger, clear, chips, inputGroup, input].some(
		(element) => element?.contains(target) ?? false,
	);
}
