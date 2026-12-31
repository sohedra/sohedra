import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { flushSync, untrack } from "svelte";

import { useButton, type PressEvent } from "../button/index.js";
import { attachmentProps, isPhone, lynxPlatform, type LynxTypes } from "../kernel/index.js";
import { FormContext } from "./form-context.js";
import { attachFocusTarget } from "./form-focus-target.js";
import type { CheckedControl, CheckedControlOptions, CheckedControlView } from "./form-types.js";

/**
 * A control whose value is a checked state (Switch, Checkbox, Radio): its press, its label's, focus
 * and blur, its validity in its field, its form's reset, and button semantics.
 */
export function useCheckedControl(
	store: CheckedControlView,
	options: () => CheckedControlOptions = () => ({}),
): CheckedControl {
	const form = FormContext.current();
	const button = useButton(() => ({
		disabled: store.disabled,
		selected: store.checked && !options().isMixed,
	}));

	function ontap(event: PressEvent) {
		const details = createChangeEventDetails<typeof REASONS.none, {}, LynxTypes>(
			REASONS.none,
			event,
			undefined,
			{},
		);
		store.setChecked(options().isRadio || !store.checked, details);
		if (lynxPlatform.focus.record.element === store.link.element) return;
		// A tap moves no focus here, so it is also when the user is done with the control. The field
		// hears of the new value first: a value it hears of later it validates as the app's own.
		flushSync();
		store.focusOut();
	}

	/** Registers again when what it stands for in a group changes. */
	const attachInput = (element: LynxElement) => {
		const owner = store.inputOwner === undefined ? store.link : store.inputOwner;
		const registration = {
			...store.inputRegistration,
			get disabled() {
				return store.disabled;
			},
			get checked() {
				return store.checked;
			},
			get missing() {
				return options().missing ?? (store.required && !store.checked);
			},
		};
		return untrack(() =>
			owner ? store.field.registerInput(owner, element, registration) : undefined,
		);
	};

	const attachLabel = () => {
		if (options().ownsLabel === false) return;
		return store.labelable.pressClaim.claim(store, (event) => {
			// Boundary: Field.Label hands over its own tap.
			if (!store.disabled) {
				ontap(event as LynxTouchEvent);
			}
		});
	};

	const attachReset = () => form.events.on("reset", store.reset);

	return {
		props: {
			ontap,
			...(isPhone() ? undefined : { onfocus: () => store.link.focus(), onblur: store.focusOut }),
			...attachmentProps(attachInput, attachLabel, attachReset, attachFocusTarget(store.link)),
		},
		after: button.after,
	};
}
