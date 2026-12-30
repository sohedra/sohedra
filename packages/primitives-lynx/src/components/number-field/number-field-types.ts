import type {
	NumberFieldDecrementState,
	NumberFieldGroupState,
	NumberFieldIncrementState,
	NumberFieldInputState,
	NumberFieldRootChangeEventDetails as PlatformChangeEventDetails,
	NumberFieldRootChangeEventReason,
	NumberFieldRootCommitEventDetails as PlatformCommitEventDetails,
	NumberFieldRootCommitEventReason,
	NumberFieldRootState,
	NumberFieldScrubAreaState,
} from "@sohedra/primitives-core/number-field";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { Props, LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	NumberFieldDecrementState,
	NumberFieldGroupState,
	NumberFieldIncrementState,
	NumberFieldInputState,
	NumberFieldRootChangeEventReason,
	NumberFieldRootCommitEventReason,
	NumberFieldRootState,
	NumberFieldScrubAreaState,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type NumberFieldRootChangeEventDetails = PlatformChangeEventDetails<LynxTypes>;
/**
 * Details of a commit. **Warning**: this is a generic event, not a change event: it can't be
 * canceled.
 */
export type NumberFieldRootCommitEventDetails = PlatformCommitEventDetails<LynxTypes>;

/** The props of NumberField.Root. */
export interface NumberFieldRootProps extends SohedraComponentProps<
	LynxElements["view"],
	NumberFieldRootState
> {
	/** The minimum value of the input element. */
	min?: number | undefined;
	/** The maximum value of the input element. */
	max?: number | undefined;
	/**
	 * When true, direct text entry may be outside the `min`/`max` range without clamping,
	 * so the field is invalid with `rangeUnderflow` or `rangeOverflow`.
	 * Step-based interactions (keyboard arrows, buttons, wheel, scrub) still clamp.
	 * @default false
	 */
	allowOutOfRange?: boolean | undefined;
	/**
	 * The small step value of the input element when incrementing while the alt key is held.
	 * Snaps to multiples of this value when `snapOnStep` is enabled.
	 * @default 0.1
	 */
	smallStep?: number | undefined;
	/**
	 * Amount to increment and decrement with the buttons and arrow keys, or to scrub with pointer
	 * movement in the scrub area. To always enable step validation on form submission, specify the
	 * `min` prop explicitly in conjunction with this prop. Specify `step="any"` to always disable
	 * step validation; interactive stepping then uses a base amount of `1`, while the alt and shift
	 * keys still step by `smallStep` and `largeStep`.
	 * @default 1
	 */
	step?: number | "any" | undefined;
	/**
	 * The large step value of the input element when incrementing while the shift key is held.
	 * Snaps to multiples of this value when `snapOnStep` is enabled.
	 * @default 10
	 */
	largeStep?: number | undefined;
	/**
	 * Whether the user must enter a value before submitting a form.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the user should be unable to change the field value.
	 * @default false
	 */
	readOnly?: boolean | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | null | undefined;
	/**
	 * The raw numeric value of the field (`bind:value`).
	 *
	 * To render an uncontrolled number field, use the `defaultValue` prop instead.
	 */
	value?: number | null | undefined;
	/**
	 * The uncontrolled value of the field when it's initially rendered.
	 *
	 * To render a controlled number field, use the `value` prop instead.
	 */
	defaultValue?: number | undefined;
	/**
	 * Whether to allow the user to scrub the input value with the mouse wheel while focused and
	 * hovering over the input, on a desktop. A scroll-view around it scrolls too, and Lynx doesn't
	 * tell which keys are held.
	 * @default false
	 */
	allowWheelScrub?: boolean | undefined;
	/**
	 * Whether the value should snap to the nearest step when incrementing or decrementing.
	 * @default false
	 */
	snapOnStep?: boolean | undefined;
	/** Options to format the input value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * Callback fired when the number value changes.
	 *
	 * The `eventDetails.reason` indicates what triggered the change:
	 * - `'input-change'` for parseable typing or programmatic text updates
	 * - `'input-clear'` when the field becomes empty
	 * - `'input-blur'` when formatting (and clamping, if enabled) occurs on blur
	 * - `'input-paste'` for paste interactions
	 * - `'keyboard'` for arrow-key/Home/End stepping (typing digits uses `'input-change'`/`'input-clear'`)
	 * - `'increment-press'` / `'decrement-press'` for button presses on the increment and decrement controls
	 * - `'wheel'` for wheel-based scrubbing
	 * - `'scrub'` for scrub area drags
	 */
	onValueChange?:
		| ((value: number | null, eventDetails: NumberFieldRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback function that is fired when the value is committed.
	 * It runs later than `onValueChange`, when:
	 * - The input is blurred after typing a value.
	 * - The pointer is released after scrubbing or pressing the increment/decrement buttons.
	 *
	 * It runs simultaneously with `onValueChange` when interacting with the keyboard or the
	 * mouse wheel.
	 *
	 * **Warning**: This is a generic event not a change event.
	 */
	onValueCommitted?:
		| ((value: number | null, eventDetails: NumberFieldRootCommitEventDetails) => void)
		| undefined;
	/**
	 * The locale of the input element.
	 * Defaults to the user's runtime locale.
	 */
	locale?: Intl.LocalesArgument | undefined;
}

/** The props of NumberField.Group. */
export interface NumberFieldGroupProps extends SohedraComponentProps<
	LynxElements["view"],
	NumberFieldGroupState
> {}

/** The props of NumberField.Increment and NumberField.Decrement. */
interface StepperButtonProps<State> extends SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	State
> {
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
}

/** The props of NumberField.Increment. */
export interface NumberFieldIncrementProps extends StepperButtonProps<NumberFieldIncrementState> {}

/** The props of NumberField.Decrement. */
export interface NumberFieldDecrementProps extends StepperButtonProps<NumberFieldDecrementState> {}

/** The props of NumberField.Input. */
export interface NumberFieldInputProps extends Omit<
	SohedraComponentProps<LynxElements["input"], NumberFieldInputState>,
	"value" | "default-value" | "disabled"
> {}

/** The props of NumberField.ScrubArea. Lynx locks no pointer, so there is no cursor to draw (`ScrubAreaCursor`). */
export interface NumberFieldScrubAreaProps extends SohedraComponentProps<
	LynxElements["view"],
	NumberFieldScrubAreaState
> {
	/**
	 * Cursor movement direction in the scrub area.
	 * @default 'horizontal'
	 */
	direction?: "horizontal" | "vertical" | undefined;
	/**
	 * Determines how many pixels the finger or the mouse must move before the value changes.
	 * A higher value will make scrubbing less sensitive.
	 * @default 2
	 */
	pixelSensitivity?: number | undefined;
}

/** What `useNumberFieldStepper` returns. */
export interface NumberFieldStepper {
	/** The button's state. */
	readonly state: NumberFieldIncrementState;
	/** For the button: its name and the press handlers. */
	readonly props: Props;
	/** For `Part`'s `after`: the button semantics, which wrap the handlers merged before them. */
	readonly after: (merged: Props) => Props;
}
