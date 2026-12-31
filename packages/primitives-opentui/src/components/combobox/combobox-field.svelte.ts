import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import { watch } from "@sohedra/primitives-core/foundation/kernel";

import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
import { type OpenTUITypes, usePlatform } from "../../foundation/kernel/index.js";

/** Whether the combobox has no value: an autocomplete's is its text. */
const isEmpty = (combobox: ComboboxStore<OpenTUITypes>) =>
	combobox.mode === "none" ? combobox.inputText === "" : !combobox.hasSelectedValue;

/**
 * The place of a combobox in its field and form: which of its elements stands for the value, whether one
 * is missing, and when the field has focus. Combobox.Root and Autocomplete.Root call it as they start.
 */
export function useComboboxField(combobox: ComboboxStore<OpenTUITypes>): void {
	const platform = usePlatform();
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
			focus: platform.focus.focus,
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
				for (const each of release) {
					each();
				}
			};
		},
	);

	const { tree, focus } = platform;
	/** What has focus of the combobox: its input, its trigger, a chip or what is in its popup. */
	const focused = $derived.by(() => {
		const { element } = focus.record;
		const { input, trigger, chips } = combobox.elements;
		const own = [input, trigger, chips, combobox.popup.positionerElement];
		return own.some((part) => tree.contains(part, element)) ? element : null;
	});
	// The field has focus while one of them does. Focus that leaves them ends what was being typed.
	watch(
		() => focused,
		(element) => {
			if (element) {
				combobox.link.focus();
			} else {
				combobox.typeaheadFocusOut(false);
				// A close by Tab has already ended it.
				if (combobox.field.state.focused) {
					combobox.steps.blurred();
				}
			}
		},
		{ lazy: true },
	);
}
