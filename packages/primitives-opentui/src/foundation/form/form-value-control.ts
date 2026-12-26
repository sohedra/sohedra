import type { InputRenderable } from "@opentui/core";
import { watch } from "@sohedra/primitives-core/foundation/kernel";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";

import { attachmentProps, usePlatform } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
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
	function onSubmit() {
		store.enter(shownText, { prevented: false, form: form.element });
		form.requestSubmit(platform.events.none());
	}

	const attach = (element: OpenTUIElement) => {
		// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
		const renderable = element.renderable as InputRenderable;
		input = renderable;
		// OpenTUI leaves the keys with a text field that takes no focus any more.
		watch(
			() => store.disabled,
			(disabled) => {
				if (disabled) renderable.blur();
			},
		);
		return untrack(() => {
			const releaseInput = store.field.registerInput(store.link, element, {
				get disabled() {
					return store.disabled;
				},
				get missing() {
					return options().required && store.serialized === "";
				},
			});
			const releaseLabel = store.labelable.pressClaim.claim(store, () => {
				if (!store.disabled) platform.focus.focus(element);
			});
			const releaseReset = form.events.on("reset", store.reset);
			return () => {
				input = null;
				releaseInput();
				releaseLabel();
				releaseReset();
			};
		});
	};
	const attachments = attachmentProps(attach, attachFocusTarget(store.link));

	return {
		get props() {
			return {
				value: store.serialized,
				focusable: !store.disabled,
				maxLength: LONGEST_TEXT,
				onInput,
				onFocus: () => store.focusIn(),
				onBlur: () => store.focusOut(shownText()),
				onSubmit,
				...attachments,
			};
		},
	};
}
