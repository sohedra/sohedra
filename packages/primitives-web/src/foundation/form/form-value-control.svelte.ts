import type {
	FieldControlLink,
	FieldRootView,
	LabelableControlId,
	LabelableView,
	TextInputSource,
} from "@sohedra/primitives-core/foundation/form";
import { BROWSER } from "esm-env";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { FocusEventHandler, FormEventHandler, KeyboardEventHandler } from "svelte/elements";

import { attachmentProps, type Props, type WebTypes } from "../kernel/index.js";
import { attachFocusTarget } from "./form-focus-target.js";
import { useFieldNativeInput } from "./form-native-input.svelte.js";

/** What the wiring reads of a text control in a Field (Field.Control, PasswordField.Input). */
export interface FieldValueControlView {
	readonly field: FieldRootView<WebTypes>;
	readonly link: FieldControlLink<WebTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The control's id in its labelable. */
	readonly controlId: LabelableControlId;
	readonly disabled: boolean;
	/** The submitted name. */
	readonly name: string | undefined;
	/** The value as the element shows it. */
	readonly serialized: string;
	/** The default value as the element's default. */
	readonly defaultSerialized: string;
	/**
	 * The element shows `text`, typed or set from outside (autofill, a script); `false` when it
	 * must show `serialized` again. The element's own text reported back is no change.
	 */
	input(text: string, event: Event, source: TextInputSource): boolean;
	/** The element took focus. */
	focusIn(): void;
	/** The element lost focus showing `text`. */
	focusOut(text: string): void;
	/** Enter in the element: `readText` gives the text to validate when it validates. */
	enter(readText: () => string, source: TextInputSource & { form: Element | null }): void;
	/** Takes text the element already shows (typed before hydration) as the value. */
	adopt(text: string): void;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What `useFieldValueControl` returns. */
export interface FieldValueControl {
	/**
	 * The control's id: its labelable's, the `id` prop or the default. A value, so the part writes
	 * it where the server HTML has it: before the part's own attributes.
	 */
	readonly id: string;
	/**
	 * For the control's element: `disabled`, `name`, its `aria-labelledby`, the server's value, the
	 * text, focus and Enter handlers, and, as attachments inside, the value it shows, its native
	 * input for the field's validity, the element a form focuses, and the native form reset.
	 */
	readonly props: Props;
	/** For `Part`'s `after`: the field's descriptions and `aria-invalid`, after the user's own. */
	readonly after: (merged: Props) => Props;
}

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
