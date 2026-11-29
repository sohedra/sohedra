import { isTouchLikePointerType } from "@sohedra/primitives-core/foundation/press";
import type { NumberFieldStepperStore, StepperInput } from "@sohedra/primitives-core/number-field";
import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

import { useButton } from "../../foundation/button/index.js";
import {
	getPointerType,
	mergeProps,
	type Props,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { usePressAndHold } from "../../foundation/press/index.js";
import { focusInputAtEnd } from "./number-field-input-focus.js";

const SELECT_NONE_STYLE = "-webkit-user-select: none; user-select: none";

/** What `useNumberFieldStepper` reads, from the part's options function. */
export interface NumberFieldStepperOptions {
	/** Whether the part renders a native `<button>`. */
	readonly nativeButton: boolean;
}

/** What `useNumberFieldStepper` returns. */
export interface NumberFieldStepper {
	/** For the button: its state, its name and the press handlers. */
	readonly props: Props;
	/** For `Part`'s `after`: the button semantics, which wrap the handlers merged before them. */
	readonly after: (merged: Props) => Props;
}

/** The press-and-hold input of a native mouse, pointer or touch event. */
export function stepperInput(event: MouseEvent): StepperInput<WebTypes> {
	return { event, modifiers: { altKey: event.altKey, shiftKey: event.shiftKey } };
}

/**
 * NumberField.Increment's and Decrement's wiring: a button out of the tab order (the input takes
 * the keys) that steps on click and repeats while pressed.
 */
export function useNumberFieldStepper(
	stepper: NumberFieldStepperStore<WebTypes>,
	options: () => NumberFieldStepperOptions,
): NumberFieldStepper {
	const root = stepper.root;
	// Read-only steppers are unavailable as buttons; `data-readonly` stays for styling.
	const locked = () => stepper.disabled || root.readOnly;

	const pressAndHold = usePressAndHold(stepper.pressAndHold, () => ({ disabled: locked() }), {
		wrap: stepperInput,
	});
	const button = useButton(() => ({
		disabled: locked(),
		native: options().nativeButton,
		focusableWhenDisabled: true,
		tabIndex: -1,
	}));

	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (event.defaultPrevented) {
			return;
		}
		stepper.click(stepperInput(event), event);
	};

	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		if (event.defaultPrevented || event.button) {
			return;
		}
		const pointerType = getPointerType(event);
		const started = stepper.pointerDown(
			stepperInput(event),
			{ pointerType, x: event.clientX, y: event.clientY },
			() => focusInputAtEnd(root.input as HTMLElement | null),
		);
		// A mouse press keeps focus on the input and starts the hold at once.
		if (started && !isTouchLikePointerType(pointerType)) {
			event.preventDefault();
		}
	};

	return {
		get props(): Props {
			return mergeProps(pressAndHold.props, {
				disabled: stepper.disabled,
				"aria-label": stepper.label,
				"aria-controls": root.controlId.value,
				// Keyboard users change the value in the input; touch screen readers still reach the
				// buttons, so they aren't `aria-hidden`.
				tabindex: -1,
				style: SELECT_NONE_STYLE,
				onclick,
				onpointerdown,
			});
		},
		after: button.after,
	};
}
