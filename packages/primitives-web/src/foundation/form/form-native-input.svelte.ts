import type {
	FieldControlLink,
	FieldRootView,
	LabelableView,
} from "@sohedra/primitives-core/foundation/form";
import type { UserChanges } from "@sohedra/primitives-core/foundation/kernel";
import type { Attachment } from "svelte/attachments";
import type { FormEventHandler } from "svelte/elements";

import { attachmentProps, type Props, type WebTypes } from "../kernel/index.js";
import { attachFieldInput } from "./form-field-input.js";
import { onFormReset } from "./form-reset.js";
import { attachUserChanges, isUserChangeEvent } from "./form-user-changes.js";
import { fieldValidationProps } from "./form-validation-props.js";

/** What a control's native input reads of the control. */
export interface FieldNativeInputView {
	readonly field: FieldRootView<WebTypes>;
	readonly labelable: LabelableView;
	/** The control's link, which the input is registered under. */
	readonly link: FieldControlLink<WebTypes>;
	readonly disabled: boolean;
	/** `false` when the input doesn't report the field's `aria-invalid`. */
	readonly reportsInvalid?: boolean | undefined;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** A native input that mirrors the store's value: a hidden input, or a slider thumb's range. */
export interface FieldNativeInputMirror {
	/** The text the input shows: the store's value. */
	readonly value: () => string;
	/** The default the browser's own reset restores; without it, the default follows the value. */
	readonly defaultValue?: (() => string) | undefined;
	/** The user's accepted changes, which the input announces. */
	readonly changes: UserChanges;
	/** Which of the control's inputs this is, for a control with several (see `attachUserChanges`). */
	readonly index?: (() => number) | undefined;
	/** A value set on the input from outside (autofill, a script); the input shows `value` after. */
	readonly set: (input: HTMLInputElement, event: Event) => void;
}

/** What `useFieldNativeInput` returns. */
export interface FieldNativeInput {
	/**
	 * For the input: a mirror's value and default, the native form reset, the mirror's
	 * announcements, and its registration with the field for its native validity.
	 */
	readonly attachments: { readonly [key: symbol]: Attachment<HTMLInputElement> };
	/** A mirror's `input` or `change` handler: a value set from outside. Its own announcements are none. */
	readonly onValueSet: FormEventHandler<HTMLInputElement>;
	/** For the end of the input's merge chain: the field's descriptions and `aria-invalid`. */
	readonly after: (props: Props) => Props;
}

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
