import type { FieldRootState } from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	Orientation,
	PlatformTypes,
	REASONS,
} from "../../foundation/kernel/index.js";

/** The state of Slider.Root, which its `render` snippet, `class` and `style` receive. */
export interface SliderRootState extends FieldRootState {
	/** The index of the active thumb. */
	activeThumbIndex: number;
	/** Whether the component should ignore user interaction. */
	disabled: boolean;
	/** Whether the thumb is currently being dragged. */
	dragging: boolean;
	/** The maximum value. */
	max: number;
	/** The minimum value. */
	min: number;
	/** The minimum steps between values in a range slider. */
	minStepsBetweenValues: number;
	/** The component orientation. */
	orientation: Orientation;
	/**
	 * The step increment of the slider when incrementing or decrementing. It will snap to multiples
	 * of this value. Decimal values are supported.
	 */
	step: number;
	/** The raw number value of the slider. */
	values: readonly number[];
}

/** Slider.Label's state: the same as the root's. */
export interface SliderLabelState extends SliderRootState {}
/** Slider.Value's state: the same as the root's. */
export interface SliderValueState extends SliderRootState {}
/** Slider.Control's state: the same as the root's. */
export interface SliderControlState extends SliderRootState {}
/** Slider.Track's state: the same as the root's. */
export interface SliderTrackState extends SliderRootState {}
/** Slider.Indicator's state: the same as the root's. */
export interface SliderIndicatorState extends SliderRootState {}
/** Slider.Thumb's state: the root's, with the thumb's own `disabled`. */
export interface SliderThumbState extends SliderRootState {}

/** How thumbs behave when they collide during pointer interactions. */
export type SliderThumbCollisionBehavior = "push" | "swap" | "none";

/** How the thumbs are aligned with the control's edges at `min` and `max`. */
export type SliderThumbAlignment = "center" | "edge" | "edge-client-only";

/** A slider's value: one number, or one per thumb. */
export type SliderValue = number | readonly number[];

/** What a change's details carry beyond the reason and the event. */
export interface SliderRootChangeEventCustomProperties {
	/** The index of the active thumb at the time of the change. */
	activeThumbIndex: number;
}

/** Why the value changed. */
export type SliderRootChangeEventReason =
	| typeof REASONS.inputChange
	| typeof REASONS.trackPress
	| typeof REASONS.drag
	| typeof REASONS.keyboard
	| typeof REASONS.none;

/** The details of a value change: why it happened, the thumb, and `cancel()` to refuse it. */
export type SliderRootChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	SliderRootChangeEventReason | T["reasons"],
	SliderRootChangeEventCustomProperties,
	T
>;

/** Why the value was committed: the same reasons as a change. */
export type SliderRootCommitEventReason = SliderRootChangeEventReason;

/** The details of a commit: a generic event, which can't be canceled. */
export type SliderRootCommitEventDetails<T extends PlatformTypes> = GenericEventDetails<
	SliderRootCommitEventReason | T["reasons"],
	{},
	T
>;

/** What a thumb registers with its slider: its input's id, which Slider.Value's `for` lists. */
export interface SliderThumbMetadata {
	/** The id of the thumb's range input. */
	readonly inputId: string | undefined;
}
