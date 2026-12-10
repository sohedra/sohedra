// A combobox's hidden inputs on the web: the list popup's, with the combobox's form part as the
// value they hold, and the input (or the trigger, while the input is inside the popup) taking the
// focus a form gives them.
import type { ComboboxStore } from "@sohedra/primitives-core/combobox";
import type { Bound } from "@sohedra/primitives-core/foundation/kernel";
import type { HTMLInputAttributes } from "svelte/elements";

import { attachmentProps, attachRef, type WebTypes } from "../../foundation/kernel/index.js";
import { type ListHiddenInput, useListHiddenInput } from "../../foundation/list/index.js";

/** What `useComboboxHiddenInput` reads, from the Root's options function. */
export interface ComboboxHiddenInputOptions {
	/** The `form` prop: the form the inputs belong to, by id. */
	readonly form: string | undefined;
	/** The `autoComplete` prop. */
	readonly autoComplete: HTMLInputAttributes["autocomplete"] | undefined;
	/** `bind:inputRef`: the single input. */
	readonly inputRef: Bound<HTMLInputElement | null | undefined>;
}

/**
 * A combobox Root's hidden inputs (see `useListHiddenInput`): the single input holds the selection,
 * or an autocomplete's text while its own input doesn't submit it, and a named multiple combobox
 * submits one input per value. Call once while the Root initialises.
 */
export function useComboboxHiddenInput(
	combobox: ComboboxStore<WebTypes>,
	options: () => ComboboxHiddenInputOptions,
): ListHiddenInput {
	const form = combobox.form;
	const selection = combobox.selection;
	const hidden = useListHiddenInput(
		{
			field: combobox.field,
			labelable: combobox.labelable,
			selection: {
				link: combobox.link,
				get multiple() {
					return combobox.mode === "multiple";
				},
				get hasSelectedValue() {
					return selection.hasSelectedValue;
				},
				get serializedValue() {
					return form.serializedValue;
				},
				get serializedDefaultValue() {
					return selection.serializedDefaultValue;
				},
				get serializedValues() {
					return form.serializedValues;
				},
				userChanges: selection.userChanges,
				reset: combobox.reset,
			},
			collection: combobox.collection,
			get disabled() {
				return combobox.disabled;
			},
			get readOnly() {
				return combobox.readOnly;
			},
			get required() {
				return combobox.required;
			},
			get formName() {
				return form.hiddenInputsName;
			},
			get ownName() {
				return form.name;
			},
			get hiddenInputId() {
				return form.hiddenInputId;
			},
			get triggerElement() {
				return combobox.focusElement;
			},
			forceMountItems: combobox.forceMountItems,
			inputText: combobox.inputTextSet,
		},
		options,
	);
	// The single input is the element a form submits from.
	const register = attachmentProps<HTMLInputElement>(
		attachRef<HTMLInputElement>(
			(element) => combobox.elements.setHiddenInput(element),
			() => combobox.elements.hiddenInput as HTMLInputElement | null,
		),
	);
	return {
		get input(): HTMLInputAttributes {
			return { ...hidden.input, ...register };
		},
		get values() {
			return hidden.values;
		},
		get each() {
			return hidden.each;
		},
	};
}
