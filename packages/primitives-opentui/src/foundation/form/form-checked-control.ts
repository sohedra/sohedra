import type { MouseEvent } from "@opentui/core";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { elementOf } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";

import { useButton, type PressEvent } from "../button/index.js";
import { attachmentProps, type OpenTUITypes } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import { attachFocusTarget } from "./form-focus-target.js";
import type { CheckedControl, CheckedControlView } from "./form-types.js";

/**
 * A control whose value is a checked state (Switch, Checkbox, Radio): its press, its label's, focus
 * and blur, its validity in its field, its form's reset, and button semantics.
 */
export function useCheckedControl(store: CheckedControlView): CheckedControl {
	const form = FormContext.current();
	const button = useButton(() => ({ disabled: store.disabled }));

	function onPress(event: PressEvent) {
		const details = createChangeEventDetails<typeof REASONS.none, {}, OpenTUITypes>(
			REASONS.none,
			event,
			undefined,
			{},
		);
		store.setChecked(!store.checked, details);
	}

	const attach = (element: OpenTUIElement) =>
		untrack(() => {
			const owner = store.inputOwner === undefined ? store.link : store.inputOwner;
			const releaseInput =
				owner &&
				store.field.registerInput(owner, element, {
					...store.inputRegistration,
					get disabled() {
						return store.disabled;
					},
					get checked() {
						return store.checked;
					},
					get missing() {
						return store.required && !store.checked;
					},
				});
			const releaseLabel = store.labelable.pressClaim.claim(store, (labelEvent) => {
				// Boundary: Field.Label hands over its own mouse event.
				const event = labelEvent as MouseEvent;
				// A label around the control hears the control's own press too.
				if (!element.contains(elementOf(event.target)) && !store.disabled) onPress(event);
			});
			const releaseReset = form.events.on("reset", store.reset);
			return () => {
				releaseInput?.();
				releaseLabel();
				releaseReset();
			};
		});

	return {
		props: {
			onPress,
			onFocus: () => store.link.focus(),
			onBlur: () => store.focusOut(),
			...attachmentProps(attach, attachFocusTarget(store.link)),
		},
		after: button.after,
	};
}
