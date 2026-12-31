import type { LynxTouchEvent } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { attachTabStop } from "../focus/index.js";
import type { LynxTypes } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import type { FieldInputFacts, FieldInputView } from "./form-types.js";

/**
 * The place of a control that holds a text in its field, label and form: its validity, what a press
 * on its label does, and the form's reset. Call it while the part starts.
 */
export function useFieldInput(
	store: FieldInputView,
	facts: FieldInputFacts,
): (element: LynxTypes["element"]) => () => void {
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
			const releaseLabel = store.labelable.pressClaim.claim(store, (event) => {
				// Boundary: Field.Label hands over its own tap.
				if (!store.disabled) {
					facts.focus(element, event as LynxTouchEvent);
				}
			});
			const releaseReset = form.events.on("reset", store.reset);
			const releaseTabStop = attachTabStop(element, () => !store.disabled);
			return () => {
				releaseInput();
				releaseLabel();
				releaseReset();
				releaseTabStop();
			};
		});
}
