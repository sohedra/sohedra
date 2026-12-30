import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** Gives the input the focus, or the trigger while the input is in the closed popup. */
export function focusComboboxControl(combobox: ComboboxStore<OpenTUITypes>): void {
	const { expanded, elements, focusElement } = combobox;
	(expanded ? elements.input : focusElement)?.focus();
}
