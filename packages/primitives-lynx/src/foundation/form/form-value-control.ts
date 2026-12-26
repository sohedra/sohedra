import type { LynxElement, LynxElements } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { attachmentProps, lynxPlatform } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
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

	const attach = (element: LynxElement) =>
		untrack(() => {
			const releaseInput = store.field.registerInput(store.link, element, {
				get disabled() {
					return store.disabled;
				},
				get missing() {
					return options().required && store.serialized === "";
				},
			});
			const releaseLabel = store.labelable.pressClaim.claim(store, () => {
				if (!store.disabled) lynxPlatform.focus.focus(element);
			});
			const releaseReset = form.events.on("reset", store.reset);
			return () => {
				releaseInput();
				releaseLabel();
				releaseReset();
			};
		});
	const attachments = attachmentProps(attach, attachFocusTarget(store.link));

	return {
		get props() {
			return {
				value: store.serialized,
				disabled: store.disabled,
				maxlength: LONGEST_TEXT,
				"confirm-type": form.isNull ? "done" : "go",
				oninput,
				onfocus: store.focusIn,
				onblur,
				onconfirm,
				...attachments,
			};
		},
	};
}
