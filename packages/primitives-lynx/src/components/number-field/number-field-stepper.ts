import {
	NumberFieldStepperStore,
	type NumberFieldStepperStoreProps,
	type NumberFieldStore,
} from "@sohedra/primitives-core/number-field";
import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

import { useButton, type PressEvent } from "../../foundation/button/index.js";
import { isPhone, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
import { pressAndHoldListeners, usePressAndHold } from "../../foundation/press/index.js";
import type { NumberFieldStepper } from "./number-field-types.js";

/** What a press gives the store: Lynx tells of no keys held with it. */
const inputOf = (event: PressEvent | LynxMouseEvent) => ({ event, modifiers: {} });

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
		press: (event, press) => {
			// The mouse's: a finger on a stepper opens no keyboard.
			const focusInput = () => {
				if (root.input) {
					lynxPlatform.focus.focus(root.input);
				}
			};
			stepper.pointerDown(inputOf(event), press, focusInput);
		},
		release: (event) => listeners.released(inputOf(event)),
		wrap: inputOf,
	});
	const button = useButton(() => ({ disabled: isLocked(), tabStop: false }));

	// A quick tap, or a screen reader's, steps once.
	function ontap(event: PressEvent) {
		const detail = pressAndHold.isMousePress ? 1 : 0;
		stepper.click(inputOf(event), { defaultPrevented: false, detail });
	}

	return {
		get state() {
			return stepper.state;
		},
		props: {
			...pressAndHold.props,
			ontap,
			"accessibility-label": stepper.label,
			// On a desktop the input keeps its focus, and so the keys.
			"ignore-focus": isPhone() ? undefined : true,
		},
		after: (merged) => ({ ...button.after(merged), focusable: false }),
	};
}
