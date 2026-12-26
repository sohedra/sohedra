import type {
	FieldRootState,
	FieldRootView,
	FieldControlLink,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	PlatformTypes,
	REASONS,
	LocaleService,
	PlatformEvent,
	Platform,
	Bound,
} from "../../foundation/kernel/index.js";
import type { NumberFormatOptionsWithRounding } from "../../foundation/number/index.js";
import type { PressAndHoldListeners } from "../../foundation/press/index.js";
import type { NumberFieldStore } from "./number-field-store.svelte.js";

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

/** The locale, format and range the typed characters are checked against. */
export interface TypingContext {
	readonly locale: LocaleService;
	readonly locales: unknown;
	readonly format: NumberFormatOptionsWithRounding | undefined;
	readonly minWithDefault: number;
	readonly allowOutOfRange: boolean;
}

/** The input's text and selection when a key is pressed. */
export interface KeyTarget {
	readonly text: string;
	readonly selectionStart: number | null;
	readonly selectionEnd: number | null;
}

/** What a key press in the input does. */
export type KeyAction =
	/** The browser handles it (typing an accepted character, caret movement, shortcuts). */
	| { readonly type: "native" }
	/** Nothing: the key is swallowed (an invalid character). */
	| { readonly type: "block" }
	/** ArrowUp/ArrowDown: a step. */
	| { readonly type: "step"; readonly direction: -1 | 1 }
	/** Home/End with `min`/`max`: jump to the bound. */
	| { readonly type: "boundary"; readonly value: number };

/** The range a Home or End key jumps to. */
export interface KeyBounds {
	readonly min: number | undefined;
	readonly max: number | undefined;
}

/** The axis a scrub area reads. */
export type ScrubDirection = "horizontal" | "vertical";

/** One pointer move of a scrub: the movement accumulated so far and what this move does. */
export interface ScrubMove {
	/** The movement accumulated towards the next step (reset after a step). */
	readonly cumulative: number;
	/**
	 * The signed amount of steps this move makes (up or right is positive), or `null` when the
	 * accumulated movement is still below the sensitivity.
	 */
	readonly steps: number | null;
}

/** The facts a platform passes with a wheel turn over the input. */
export interface NumberFieldWheelFacts {
	/** Whether the turn is a pinch-zoom (the web's wheel with `ctrlKey`). */
	readonly zoom: boolean;
}

/** What text entry reads and calls on its number field: `NumberFieldStore` is one. */
export interface NumberFieldTextEntryView<T extends PlatformTypes = PlatformTypes> {
	readonly field: FieldRootView<T>;
	readonly link: FieldControlLink<T>;
	readonly name: string | undefined;
	readonly value: number | null;
	readonly inputValue: string;
	readonly min: number | undefined;
	readonly max: number | undefined;
	readonly minWithDefault: number;
	readonly readOnly: boolean;
	readonly interactive: boolean;
	readonly allowOutOfRange: boolean;
	readonly allowWheelScrub: boolean;
	/** The input element: the wheel steps only while it holds focus. */
	readonly input: T["element"] | null;
	readonly format: NumberFormatOptionsWithRounding | undefined;
	readonly locale: unknown;
	readonly hasManualInput: boolean;
	readonly hasPendingCommit: boolean;
	readonly committedValue: number | null;
	stepAmount(modifiers?: StepModifiers): number;
	setValue(
		unvalidated: number | null,
		details: NumberFieldRootChangeEventDetails<T>,
		step?: NumberFieldStep,
	): boolean;
	increment(amount: number, params: IncrementParams<T>): boolean;
	commit(
		value: number | null,
		reason: NumberFieldRootCommitEventReason,
		event: PlatformEvent<T, NumberFieldRootCommitEventReason>,
	): void;
	resetLastChanged(value?: number | null): void;
	holdText(text: string): void;
	releaseText(text?: string): void;
	syncText(): void;
}

/** What a number field's text entry is given once, when it is built. */
export interface NumberFieldTextEntryDeps<T extends PlatformTypes> {
	/** The number field the text is entered into. */
	readonly root: NumberFieldTextEntryView<T>;
	/** The platform: its locale service parses and formats, its focus says where the text is. */
	readonly platform: Pick<Platform<T>, "locale" | "focus">;
}

/** The NumberField.Root props the store reads. The `value` binding is one of the deps. */
export interface NumberFieldStoreProps<T extends PlatformTypes> {
	/** The input's id, unless its labelable gives one. */
	readonly id: string | undefined;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: number | null | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: number | null, details: NumberFieldRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called when a value is committed: a blur, a release, a key or a wheel turn. */
	readonly onValueCommitted:
		| ((value: number | null, details: NumberFieldRootCommitEventDetails<T>) => void)
		| undefined;
	/** The lowest value; none when absent. */
	readonly min: number | undefined;
	/** The highest value; none when absent. */
	readonly max: number | undefined;
	/** The amount a plain step moves by; `"any"` steps by 1. @default 1 */
	readonly step: number | "any" | undefined;
	/** The amount a step with alt moves by. @default 0.1 */
	readonly smallStep: number | undefined;
	/** The amount a step with shift moves by. @default 10 */
	readonly largeStep: number | undefined;
	/** Whether a form needs a value. */
	readonly required: boolean | undefined;
	/** Whether the field ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** Whether the user can't change the value. */
	readonly readOnly: boolean | undefined;
	/** The field's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The id of the form the field's inputs belong to, when it isn't the one they sit in. */
	readonly form?: string | undefined;
	/** Whether the wheel steps the focused input. */
	readonly allowWheelScrub: boolean | undefined;
	/** Whether a step snaps to the step grid. */
	readonly snapOnStep: boolean | undefined;
	/** Whether typed text may leave the range unclamped. */
	readonly allowOutOfRange: boolean | undefined;
	/** How the value is formatted and parsed. */
	readonly format: NumberFormatOptionsWithRounding | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
}

/** What a number field is given once, when it is built. */
export interface NumberFieldStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<number | null | undefined>;
	/** The field the number field is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the number field: disabling it disables the number field. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the number field is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The input's id when neither the `id` prop nor the labelable gives one. */
	readonly defaultId: string;
	/** The platform: its locale service formats and parses; its text entry reads focus. */
	readonly platform: Pick<Platform<T>, "locale" | "focus">;
}

/** A step: how far, which way, why, and from which value. */
export interface IncrementParams<T extends PlatformTypes> {
	/** The step's direction. */
	readonly direction: NumberFieldDirection;
	/** What made the step. */
	readonly reason: NumberFieldDirectionalChangeReason;
	/** The platform's event for the step. */
	readonly event: PlatformEvent<T, NumberFieldDirectionalChangeReason>;
	/** The value to step from; the stored value when `null` or omitted. */
	readonly currentValue?: number | null | undefined;
	/** The modifier keys held: alt steps by `smallStep`, shift by `largeStep`. */
	readonly modifiers?: StepModifiers | undefined;
	/** How many steps of `amount` the change makes: any amount for a scrub. @default 1 */
	readonly steps?: number | undefined;
}

export type ValueCallback<T extends PlatformTypes> =
	| ((value: number | null | undefined, details: NumberFieldRootChangeEventDetails<T>) => void)
	| undefined;

export type ScrubEvent<T extends PlatformTypes> = PlatformEvent<T, typeof REASONS.scrub>;

/** The ScrubArea props the store reads. */
export interface NumberFieldScrubAreaStoreProps {
	/** The axis the area reads. @default "horizontal" */
	readonly direction: ScrubDirection | undefined;
	/** How many pixels the pointer moves before the value steps. @default 2 */
	readonly pixelSensitivity: number | undefined;
}

/** The range and the steps a number is checked against. */
export interface NumberRange {
	readonly min: number | undefined;
	readonly max: number | undefined;
	readonly step: number | "any" | undefined;
}

/** What a scrub area is given once, when it is built. */
export interface NumberFieldScrubAreaStoreDeps<T extends PlatformTypes> {
	/** The number field the area scrubs. */
	readonly root: NumberFieldStore<T>;
}

export type PressReason = typeof REASONS.incrementPress | typeof REASONS.decrementPress;

/** A press on a stepper: the platform's event and the modifier keys it carried. */
export interface StepperPressFacts<T extends PlatformTypes> {
	/** The platform's event for the press. */
	readonly event: PlatformEvent<T, PressReason>;
	/** The modifier keys held: alt steps by `smallStep`, shift by `largeStep`. */
	readonly modifiers: StepModifiers;
}

/** The facts of a click on a stepper. */
export interface StepperClickFacts {
	/** Whether a handler before the stepper's prevented the click. */
	readonly defaultPrevented: boolean;
	/** The click count: `0` for a keyboard or assistive click. */
	readonly detail: number;
}

/** The Increment or Decrement props the store reads. */
export interface NumberFieldStepperStoreProps {
	/** Whether the button ignores user interaction. */
	readonly disabled: boolean | undefined;
}

/** What a stepper is given once, when it is built. */
export interface NumberFieldStepperStoreDeps<T extends PlatformTypes> {
	/** The number field the stepper steps. */
	readonly root: NumberFieldStore<T>;
	/** The platform's listeners for a hold: the release anywhere, the blocked context menu. */
	readonly listeners: PressAndHoldListeners<StepperPressFacts<T>>;
	/** Whether the stepper increments (NumberField.Increment) or decrements. */
	readonly isIncrement: boolean;
	/** The platform: its scheduler times a hold, its locale service parses the typed text. */
	readonly platform: Pick<Platform<T>, "scheduler" | "locale">;
}
