import {
	NumberFieldStepperStore,
	type NumberFieldStepperStoreProps,
	type NumberFieldStore,
} from "@sohedra/primitives-core/number-field";

import { useButton, type PressEvent } from "../../foundation/button/index.js";
import { modifiersOf, type OpenTUITypes, usePlatform } from "../../foundation/kernel/index.js";
import { pressAndHoldListeners, usePressAndHold } from "../../foundation/press/index.js";
import type { NumberFieldStepper } from "./number-field-types.js";

/** What a press gives the store: Alt and Shift change how far it steps. */
const inputOf = (event: PressEvent) => ({
	event,
	modifiers: "modifiers" in event ? modifiersOf(event) : {},
});

/**
 * NumberField.Increment's and Decrement's store and wiring: a button no key reaches (the input takes
 * the keys), which steps on a click and repeats while pressed.
 */
export function useNumberFieldStepper(
	root: NumberFieldStore<OpenTUITypes>,
	props: () => NumberFieldStepperStoreProps,
	fixed: { readonly isIncrement: boolean },
): NumberFieldStepper {
	const platform = usePlatform();
	const listeners = pressAndHoldListeners<ReturnType<typeof inputOf>>();
	const stepper = new NumberFieldStepperStore<OpenTUITypes>(props, {
		root,
		listeners,
		isIncrement: fixed.isIncrement,
		platform,
	});
	/** Read-only steppers are unavailable as buttons too. */
	const isLocked = () => !stepper.interactive;
	const pressAndHold = usePressAndHold(stepper.pressAndHold, () => ({ disabled: isLocked() }), {
		press(event) {
			const press = { pointerType: "mouse", x: event.x, y: event.y } as const;
			// Focus goes to the input, whose keys go on stepping, and not to the button.
			stepper.pointerDown(inputOf(event), press, () => {
				if (root.input) {
					platform.focus.focus(root.input);
				}
			});
		},
		release: (event) => listeners.released(inputOf(event)),
		wrap: inputOf,
	});
	const button = useButton(() => ({ disabled: isLocked() }));

	return {
		get state() {
			return stepper.state;
		},
		props: pressAndHold.props,
		after: (merged) => ({ ...button.after(merged), focusable: false }),
	};
}
