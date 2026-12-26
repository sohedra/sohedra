import {
	NumberFieldStepperStore,
	type NumberFieldStepperStoreProps,
	type NumberFieldStore,
} from "@sohedra/primitives-core/number-field";
import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

import { useButton, type PressEvent } from "../../foundation/button/index.js";
import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
import { pressAndHoldListeners, usePressAndHold } from "../../foundation/press/index.js";
import type { NumberFieldStepper } from "./number-field-types.js";

/** What a press gives the store: a phone holds no other keys. */
const inputOf = (event: PressEvent) => ({ event, modifiers: {} });

/**
 * NumberField.Increment's and Decrement's store and wiring: a button no key reaches (the input takes
 * the keys), which steps on a tap and repeats while pressed.
 */
export function useNumberFieldStepper(
	root: NumberFieldStore<LynxTypes>,
	props: () => NumberFieldStepperStoreProps,
	fixed: { readonly isIncrement: boolean },
): NumberFieldStepper {
	const listeners = pressAndHoldListeners<ReturnType<typeof inputOf>>();
	const stepper = new NumberFieldStepperStore<LynxTypes>(props, {
		root,
		listeners,
		isIncrement: fixed.isIncrement,
		platform: lynxPlatform,
	});
	/** Read-only steppers are unavailable as buttons too. */
	const isLocked = () => !stepper.interactive;
	const pressAndHold = usePressAndHold(stepper.pressAndHold, () => ({ disabled: isLocked() }), {
		press: (event: LynxTouchEvent, press) => {
			// A finger on a stepper doesn't open the keyboard.
			stepper.pointerDown(inputOf(event), press, () => {});
		},
		release: (event: LynxTouchEvent) => listeners.released(inputOf(event)),
	});
	const button = useButton(() => ({ disabled: isLocked() }));

	// A quick tap, or a screen reader's, steps once.
	function ontap(event: PressEvent) {
		stepper.click(inputOf(event), { defaultPrevented: false, detail: 0 });
	}

	return {
		get state() {
			return stepper.state;
		},
		props: { ...pressAndHold.props, ontap, "accessibility-label": stepper.label },
		after: (merged) => ({ ...button.after(merged), focusable: false }),
	};
}
