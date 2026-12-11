import type { Attachment } from "svelte/attachments";
import type { FormEventHandler } from "svelte/elements";

import { attachmentProps } from "../kernel/index.js";
import { attachFieldInput } from "./form-field-input.js";
import { onFormReset } from "./form-reset.js";
import type {
	FieldNativeInputView,
	FieldNativeInputMirror,
	FieldNativeInput,
} from "./form-types.js";
import { attachUserChanges, isUserChangeEvent } from "./form-user-changes.js";
import { fieldValidationProps } from "./form-validation-props.js";

/**
 * The native-input half of a control in a field: the input that holds the field's native validity
 * and follows a native form reset, which restores the default without the change callback. A
 * `mirror` input also shows the store's value, announces the user's accepted changes with `input`
 * and `change`, and takes a value set from outside, showing the store's value again after it.
 */
export function useFieldNativeInput(
	view: FieldNativeInputView,
	mirror?: FieldNativeInputMirror,
): FieldNativeInput {
	const attachReset: Attachment<HTMLElement> = (element) => onFormReset(element, view.reset);
	const attachToField = attachFieldInput(view.field, view.link);
	const attachments =
		mirror === undefined
			? attachmentProps<HTMLInputElement>(attachReset, attachToField)
			: attachmentProps<HTMLInputElement>(
					attachMirror(mirror),
					attachReset,
					attachUserChanges(mirror.changes, mirror.index),
					attachToField,
				);

	const onValueSet: FormEventHandler<HTMLInputElement> = (event) => {
		if (mirror === undefined || isUserChangeEvent(event)) {
			return;
		}
		const input = event.currentTarget;
		mirror.set(input, event);
		// A refused, ignored or canceled value is set back.
		const value = mirror.value();
		if (input.value !== value) {
			input.value = value;
		}
	};

	return { attachments, onValueSet, after: fieldValidationProps(view.field, view.labelable, view) };
}

/** Keeps the input's value and default in step with the store. */
function attachMirror(mirror: FieldNativeInputMirror): Attachment<HTMLInputElement> {
	return (input) => {
		// Native validity sees a value the app set before the field's change watcher reads it.
		$effect.pre(() => {
			const value = mirror.value();
			if (mirror.defaultValue === undefined) {
				if (input.value !== value) {
					input.value = value;
				}
				// The default follows the value, so the browser's own reset keeps it until the store
				// restores `defaultValue`.
				if (input.defaultValue !== value) {
					input.defaultValue = value;
				}
				return;
			}
			// Before the value: while the input is untouched, its value follows its default.
			const defaultValue = mirror.defaultValue();
			if (input.defaultValue !== defaultValue) {
				input.defaultValue = defaultValue;
			}
			if (input.value !== value) {
				input.value = value;
			}
		});
	};
}
