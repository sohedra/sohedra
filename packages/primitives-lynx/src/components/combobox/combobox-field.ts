import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { watch } from "@sohedra/primitives-core/foundation/kernel";

import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";

/** Whether the combobox has no value: an autocomplete's is its text. */
const isEmpty = (combobox: ComboboxStore<LynxTypes>) =>
	combobox.mode === "none" ? combobox.inputText === "" : !combobox.hasSelectedValue;

/**
 * The place of a combobox in its field and form: which of its elements stands for the value, whether one
 * is missing, and when the field has focus. Combobox.Root and Autocomplete.Root call it as they start.
 */
export function useComboboxField(combobox: ComboboxStore<LynxTypes>): void {
	const attachInput = useFieldInput(
		{
			field: combobox.field,
			link: combobox.link,
			labelable: combobox.labelable,
			get disabled() {
				return combobox.disabled;
			},
			reset: combobox.reset,
		},
		{
			// The user can't change a read-only combobox.
			missing: () => combobox.required && !combobox.readOnly && isEmpty(combobox),
			focus: lynxPlatform.focus.focus,
		},
	);
	const attachFocus = attachFocusTarget(combobox.link);
	// The input, or the trigger while the input is inside the popup, stands for the value in its field.
	watch(
		() => combobox.focusElement,
		(element) => {
			if (!element) return undefined;
			const release = [attachInput(element), attachFocus(element)];
			return () => {
				for (const each of release) each();
			};
		},
	);

	// While the input is inside the popup, the field is in use while that is open: a phone tells no focus
	// of the trigger. A press outside has already ended it.
	watch(
		() => combobox.popup.open,
		(isOpen) => {
			if (!combobox.inputInsidePopup) return;
			if (isOpen) combobox.link.focus();
			else if (combobox.field.state.focused) combobox.steps.blurred();
		},
		{ lazy: true },
	);
}
