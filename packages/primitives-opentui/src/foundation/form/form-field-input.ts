import { untrack } from "svelte";

import type { OpenTUITypes } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import type { FieldInputFacts, FieldInputView } from "./form-types.js";

/**
 * The place of a control that holds a text in its field, label and form: its validity, what a press
 * on its label does, and the form's reset. Call it while the part starts.
 */
export function useFieldInput(
	store: FieldInputView,
	facts: FieldInputFacts,
): (element: OpenTUITypes["element"]) => () => void {
	const form = FormContext.current();
	return (element) =>
		untrack(() => {
			const releaseInput = store.field.registerInput(store.link, element, {
				get disabled() {
					return store.disabled;
				},
				get missing() {
					return facts.missing();
				},
				get mismatch() {
					return facts.mismatch?.();
				},
			});
			// OpenTUI gives a disabled control no focus.
			const releaseLabel = store.labelable.pressClaim.claim(store, () => facts.focus(element));
			const releaseReset = form.events.on("reset", store.reset);
			return () => {
				releaseInput();
				releaseLabel();
				releaseReset();
			};
		});
}
