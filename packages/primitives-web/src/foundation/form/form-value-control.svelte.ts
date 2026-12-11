import { BROWSER } from "esm-env";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { FocusEventHandler, FormEventHandler, KeyboardEventHandler } from "svelte/elements";

import { attachmentProps } from "../kernel/index.js";
import { attachFocusTarget } from "./form-focus-target.js";
import { useFieldNativeInput } from "./form-native-input.svelte.js";
import type { FieldValueControlView, FieldValueControl } from "./form-types.js";

/**
 * A text control in a Field (Field.Control, PasswordField.Input), whose one element is both the
 * focus target and the native input: its id and label, the text its element shows (typed, or set
 * from outside with `input` or `change`), focus, blur and Enter, its native input registered with
 * the field, the element a form focuses, and the native form reset, which restores the default
 * without the change callback.
 */
export function useFieldValueControl(store: FieldValueControlView): FieldValueControl {
	const { labelable, controlId } = store;
	// One element is both halves: the focus target and the native input.
	const native = useFieldNativeInput(store);

	// Typing sends `input`; autofill or a script may send `change` alone. A canceled or declined
	// change, or a disabled control, shows the store's value again.
	const onTextChange: FormEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		if (!store.input(input.value, event, { prevented: event.defaultPrevented })) {
			input.value = store.serialized;
		}
	};
	const onfocus: FocusEventHandler<HTMLInputElement> = () => store.focusIn();
	const onblur: FocusEventHandler<HTMLInputElement> = (event) =>
		store.focusOut(event.currentTarget.value);
	// Enter in a text input: a `render` snippet's `<textarea>` keeps it for a new line.
	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		if (input.tagName !== "INPUT" || event.key !== "Enter") {
			return;
		}
		store.enter(() => input.value, { prevented: event.defaultPrevented, form: input.form });
	};

	/** Keeps the element's value and default value in step with the store. */
	const attachValue: Attachment<HTMLElement> = (element) => {
		const input = element as HTMLInputElement;
		// Text typed before hydration differs from the server-rendered default: keep it, as a native
		// `bind:value` does.
		if ("defaultValue" in input && input.value !== input.defaultValue) {
			untrack(() => store.adopt(input.value));
		}
		// The element holds a value set from outside before the field's change watcher reads native
		// validity, or validation would see the old value.
		$effect.pre(() => {
			const text = store.serialized;
			const defaultText = store.defaultSerialized;
			if (!("defaultValue" in input)) {
				return;
			}
			// Set before `value`: on an input the user hasn't edited, setting `defaultValue` also sets
			// `value`. Unchanged values aren't rewritten, which keeps the caret and `minlength` working.
			if (input.defaultValue !== defaultText) {
				input.defaultValue = defaultText;
			}
			if (input.value !== text) {
				input.value = text;
			}
		});
	};

	const attachments = {
		...attachmentProps(attachFocusTarget(store.link)),
		...native.attachments,
		...attachmentProps(attachValue),
	};

	return {
		get id() {
			return controlId.value;
		},
		get props() {
			return {
				disabled: store.disabled,
				name: store.name,
				"aria-labelledby": labelable.labelId,
				// The server renders the value; in the browser `attachValue` owns it, so hydration
				// never overwrites text typed before it.
				...(BROWSER ? undefined : { value: store.serialized }),
				oninput: onTextChange,
				onchange: onTextChange,
				onfocus,
				onblur,
				onkeydown,
				...attachments,
			};
		},
		after: native.after,
	};
}
