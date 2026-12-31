import type { InputRenderable } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachmentProps, usePlatform } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import { useFieldInput } from "./form-field-input.js";
import { attachFocusTarget } from "./form-focus-target.js";
import type {
	FieldValueControl,
	FieldValueControlOptions,
	FieldValueControlView,
} from "./form-types.js";

/** OpenTUI's own limit is 1000 characters, which cuts a longer text without a word. */
const LONGEST_TEXT = 100_000;

/**
 * A text control in a Field (Field.Control, PasswordField.Input) on OpenTUI's `<input>`: the text it
 * shows, focus and blur, its validity in its field, its form's reset, and Enter, which submits its
 * form.
 */
export function useFieldValueControl(
	store: FieldValueControlView,
	options: () => FieldValueControlOptions,
): FieldValueControl {
	const form = FormContext.current();
	const platform = usePlatform();
	let input: InputRenderable | null = null;
	const shownText = () => input?.value ?? store.serialized;

	function onInput(text: string) {
		// OpenTUI hands over the text without its key.
		if (!store.input(text, platform.events.none(), { prevented: false }) && input) {
			input.value = store.serialized;
		}
	}
	function onBlur() {
		// OpenTUI also blurs a text field that is gone or was disabled, which validates nothing.
		if (input && !store.disabled) {
			store.focusOut(shownText());
		}
	}
	function onSubmit() {
		store.enter(shownText, { prevented: false, form: form.element });
		form.submitOnKey(platform.events.none());
	}

	const attach = (element: OpenTUIElement) => {
		// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
		const renderable = element.renderable as InputRenderable;
		input = renderable;
		// OpenTUI leaves the keys with a text field that takes no focus any more.
		watch(
			() => store.disabled,
			(disabled) => {
				if (disabled) {
					renderable.blur();
				}
			},
		);
		return () => {
			input = null;
		};
	};
	const attachInput = useFieldInput(store, {
		missing: () => options().required && store.serialized === "",
		focus: platform.focus.focus,
	});
	const attachments = attachmentProps(attach, attachInput, attachFocusTarget(store.link));

	return {
		get props() {
			return {
				value: store.serialized,
				focusable: !store.disabled,
				maxLength: LONGEST_TEXT,
				onInput,
				onFocus: () => store.focusIn(),
				onBlur,
				onSubmit,
				...attachments,
			};
		},
	};
}
