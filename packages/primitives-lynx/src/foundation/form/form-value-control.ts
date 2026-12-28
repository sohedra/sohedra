import type { LynxElements } from "@sohedra/svelte-lynx";

import { takeFieldKey } from "../filter/index.js";
import { attachmentProps, isPhone, lynxPlatform } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import { useFieldInput } from "./form-field-input.js";
import { attachFocusTarget } from "./form-focus-target.js";
import type {
	FieldValueControl,
	FieldValueControlOptions,
	FieldValueControlView,
} from "./form-types.js";

/** Lynx's own limit is 140 characters, which cuts a longer text without a word. */
const LONGEST_TEXT = 100_000;

/**
 * A text control in a Field (Field.Control, PasswordField.Input) on Lynx's `<input>`: the text it
 * shows, focus and blur, its validity in its field, its form's reset, and the keyboard's confirm key,
 * which submits its form.
 */
export function useFieldValueControl(
	store: FieldValueControlView,
	options: () => FieldValueControlOptions,
): FieldValueControl {
	const form = FormContext.current();

	const oninput: LynxElements["input"]["oninput"] = (event) => {
		if (!store.input(event.detail.value, event, { prevented: false })) {
			// The attribute still has the old text, so writing it again would reach nothing.
			void event.currentTarget.invoke("setValue", { value: store.serialized });
		}
	};
	const onblur: LynxElements["input"]["onblur"] = (event) => store.focusOut(event.detail.value);
	const onconfirm: LynxElements["input"]["onconfirm"] = (event) => {
		store.enter(() => event.detail.value, { prevented: false, form: form.element });
		form.requestSubmit(event);
	};

	const attachInput = useFieldInput(store, {
		missing: () => options().required && store.serialized === "",
		focus: lynxPlatform.focus.focus,
	});
	const attachments = attachmentProps(attachInput, attachFocusTarget(store.link));

	return {
		get props() {
			return {
				value: store.serialized,
				disabled: store.disabled,
				maxlength: LONGEST_TEXT,
				"confirm-type": form.isNull ? "done" : "go",
				// A popup around it that leaves the focus alone would keep a tap from it.
				"ignore-focus": false,
				oninput,
				onfocus: store.focusIn,
				onblur,
				onconfirm,
				// A phone sends the page no key.
				...(isPhone() ? {} : { onkeydown: takeFieldKey }),
				...attachments,
			};
		},
	};
}
