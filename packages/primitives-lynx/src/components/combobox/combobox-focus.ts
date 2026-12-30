import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

import { isPhone, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";

/**
 * Gives the input a desktop's focus, or the trigger while the input is in the closed popup. Not a
 * phone's: that would open its keyboard.
 */
export function focusComboboxControl(combobox: ComboboxStore<LynxTypes>): void {
	if (isPhone()) return;
	const { expanded, elements, focusElement } = combobox;
	const control = expanded ? elements.input : focusElement;
	if (control) {
		lynxPlatform.focus.focus(control);
	}
}
