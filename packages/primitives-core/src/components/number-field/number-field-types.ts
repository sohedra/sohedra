import type { FieldRootState } from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";

/** The state of NumberField.Root, which its `render` snippet, `class` and `style` receive. */
export interface NumberFieldRootState extends FieldRootState {
	/** The raw numeric value of the field. */
	value: number | null;
	/** The formatted string value presented in the input element. */
	inputValue: string;
	/** Whether the user must enter a value before submitting a form. */
	required: boolean;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the user should be unable to change the field value. */
	readOnly: boolean;
	/** Whether the user is currently scrubbing the field. */
	scrubbing: boolean;
}

/** A step's direction: `1` up, `-1` down. */
export type NumberFieldDirection = -1 | 1;

/** The modifier keys held during a step: alt steps by `smallStep`, shift by `largeStep`. */
export interface StepModifiers {
	readonly altKey?: boolean | undefined;
	readonly shiftKey?: boolean | undefined;
}

/** The step a change makes: from which value, by how much and how many times. */
export interface NumberFieldStep {
	/** The value the step moves from. */
	readonly previousValue: number;
	/** One step's signed amount. */
	readonly step: number;
	/** How many steps the change makes: any amount for a scrub. */
	readonly steps: number;
	/** Whether it is a small (alt) step, which snaps to the nearest grid point. */
	readonly small: boolean;
}

/** Why the value changed. */
export type NumberFieldRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.inputClear
	| typeof REASONS.inputBlur
	| typeof REASONS.inputPaste
	| typeof REASONS.keyboard
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.none;

/** The reasons of a change made by a step (a button, a key, the wheel, a scrub). */
export type NumberFieldDirectionalChangeReason =
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.keyboard;

/** What a change's details carry beyond the reason and the event. */
export interface NumberFieldChangeEventCustomProperties {
	/** The step's direction, for a change made by a step. */
	direction?: NumberFieldDirection | undefined;
}

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type NumberFieldRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	NumberFieldRootChangeEventReason | T["reasons"],
	NumberFieldChangeEventCustomProperties,
	T
>;

/** Why the value was committed (`none` is never used: kept for other components' sake). */
export type NumberFieldRootCommitEventReason =
	| typeof REASONS.inputBlur
	| typeof REASONS.inputClear
	| typeof REASONS.keyboard
	| typeof REASONS.incrementPress
	| typeof REASONS.decrementPress
	| typeof REASONS.wheel
	| typeof REASONS.scrub
	| typeof REASONS.none;

/** The details of a commit: a generic event, which can't be canceled. */
export type NumberFieldRootCommitEventDetails<T extends PlatformTypes> = GenericEventDetails<
	NumberFieldRootCommitEventReason | T["reasons"],
	{},
	T
>;

/** NumberField.Group's state: the same as the root's. */
export interface NumberFieldGroupState extends NumberFieldRootState {}
/** NumberField.Increment's state: the root's, with its own `disabled`. */
export interface NumberFieldIncrementState extends NumberFieldRootState {}
/** NumberField.Decrement's state: the root's, with its own `disabled`. */
export interface NumberFieldDecrementState extends NumberFieldRootState {}
/** NumberField.Input's state: the same as the root's. */
export interface NumberFieldInputState extends NumberFieldRootState {}
/** NumberField.ScrubArea's state: the same as the root's. */
export interface NumberFieldScrubAreaState extends NumberFieldRootState {}
/** NumberField.ScrubAreaCursor's state: the same as the root's. */
export interface NumberFieldScrubAreaCursorState extends NumberFieldRootState {}
