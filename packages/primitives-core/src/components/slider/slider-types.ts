import type {
	FieldRootState,
	FieldRootView,
	FieldsetView,
	LabelableView,
} from "../../foundation/form/index.js";
import type {
	ChangeEventDetails,
	GenericEventDetails,
	Orientation,
	FocusFacts,
	PlatformTypes,
	REASONS,
	Rect,
	Point,
	PlatformEvent,
	NumberFormatOptions,
	Bound,
	Platform,
} from "../../foundation/kernel/index.js";
import type { Move } from "../../foundation/move/index.js";
import type { SliderStore } from "./slider-store.svelte.js";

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
export interface SliderThumbFacts {
	/** The id of the thumb's range input. */
	readonly inputId: string | undefined;
}

/** A move made on a thumb, with what the thumb knows about its slider. */
export interface SliderMoveFacts {
	readonly move: Move;
	readonly shiftKey: boolean;
	/** The thumb's index and the slider's values. */
	readonly index: number;
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly largeStep: number;
	readonly minStepsBetweenValues: number;
	readonly rtl: boolean;
}

/** The control as the platform measures it on a press or a move. */
export interface MeasuredTrack {
	/** The control's box in layout coordinates (web: `getBoundingClientRect()`). */
	readonly rect: Rect;
	/**
	 * The border and padding at the control's start (inline start, or top when vertical) and end
	 * (inline end, or bottom): the pointer can't reach a value there.
	 */
	readonly startPadding: number;
	readonly endPadding: number;
}

/** How a pointer position is read along the control. */
export interface TrackAxis {
	/** A vertical control runs from its bottom (0) to its top (1). */
	readonly vertical: boolean;
	/** A horizontal right-to-left control runs from its right edge. */
	readonly rtl: boolean;
	/**
	 * How far (px) the control's ends are inset, so a thumb that stays inside the control (half its
	 * size) has its center at 0 and 1.
	 */
	readonly inset: number;
	/**
	 * Where the pointer grabbed the thumb, relative to the thumb's center (px along the axis): the
	 * thumb's center follows the pointer, not the point that was grabbed.
	 */
	readonly grabOffset: number;
}

/** A thumb as the platform measures it when the slider is pressed. */
export interface MeasuredThumb {
	/** The thumb's center along the slider's axis (x, or y when vertical). */
	readonly midpoint: number;
	/** The thumb's length along the slider's axis. */
	readonly size: number;
	/** Whether the thumb's input is disabled (a disabled thumb is never picked). */
	readonly disabled: boolean;
}

/** Where a pointer put the thumbs: the new value, the thumb that moved, and whether it swapped. */
export interface SliderProposal {
	readonly value: number | number[];
	readonly thumbIndex: number;
	readonly didSwap: boolean;
}

/** What a collision is resolved from. */
export interface ThumbCollisionInput {
	readonly behavior: SliderThumbCollisionBehavior;
	/** The slider's values. */
	readonly values: readonly number[];
	/** The values the gesture last applied, when they differ from `values`. */
	readonly currentValues: readonly number[] | null | undefined;
	/** The values when the gesture started. */
	readonly initialValues: readonly number[] | null | undefined;
	readonly pressedIndex: number;
	readonly nextValue: number;
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly minStepsBetweenValues: number;
}

/** Where the pointer is, and the control it moves along (`null` while it isn't rendered). */
export interface SliderPointerPosition {
	readonly point: Point;
	readonly track: MeasuredTrack | null;
}

/** A press on the control: the pointer, the control, and the thumbs in document order. */
export interface SliderPressPosition extends SliderPointerPosition {
	readonly thumbs: readonly (MeasuredThumb | null)[];
}

/** A press that starts a gesture: where it is, and the kind of input. */
export interface SliderPressFacts extends SliderPressPosition {
	/**
	 * `pointer` for a pointer press (mouse, pen, or a finger the platform reports as a pointer);
	 * `touch` for a touch the platform reports without one.
	 */
	readonly kind: "pointer" | "touch";
}

/**
 * What a press asks of the platform: the thumb it drives, when that thumb takes focus, and
 * whether the value jumps to the pointer (`apply` the proposal as a `track-press`).
 */
export interface SliderPress {
	readonly proposal: SliderProposal;
	readonly jump: boolean;
	/**
	 * `now`, or `next-frame` (after the press settles), or `keep`: the thumb has focus already, and
	 * the press must not move it (the web prevents the pointer's default).
	 */
	readonly focus: "now" | "next-frame" | "keep";
}

export type PointerReason = typeof REASONS.trackPress | typeof REASONS.drag;

/** What a press reads and calls on its slider: `SliderStore` is one. */
export interface SliderDragView<T extends PlatformTypes = PlatformTypes> {
	readonly values: readonly number[];
	readonly min: number;
	readonly max: number;
	readonly step: number;
	readonly minStepsBetweenValues: number;
	readonly vertical: boolean;
	readonly rtl: boolean;
	/** Whether inset thumbs stay inside the control (`thumbAlignment` edge). */
	readonly inset: boolean;
	readonly isArrayValue: boolean;
	readonly thumbCollisionBehavior: SliderThumbCollisionBehavior;
	/** The reason of the last applied change. */
	readonly lastChangeReason: SliderRootChangeEventReason;
	/** The thumbs, in document order. */
	readonly thumbs: { elementAt(index: number): T["element"] | null };
	setActive(index: number): void;
	setValue(next: SliderValue, details: SliderRootChangeEventDetails<T>): boolean;
	commitValue(
		value: SliderValue,
		reason: SliderRootChangeEventReason,
		event: PlatformEvent<T, SliderRootChangeEventReason>,
	): void;
}

/** What a press is given once, when it is built. */
export interface SliderDragDeps<T extends PlatformTypes = PlatformTypes> {
	/** The slider the press reads and changes. */
	readonly root: SliderDragView<T>;
	/** Where focus is: a pointer press on a focused thumb keeps its focus. */
	readonly focus: FocusFacts<T>;
}

/** The Slider.Root props the store reads. The `value` binding is one of the deps. */
export interface SliderStoreProps<T extends PlatformTypes> {
	/** The root's id: the `id` prop, else the generated one. */
	readonly id: string;
	/** The initial value, and the value a form reset restores. */
	readonly defaultValue: SliderValue | undefined;
	/** Called with a proposed value, before it is written. */
	readonly onValueChange:
		| ((value: SliderValue, details: SliderRootChangeEventDetails<T>) => void)
		| undefined;
	/** Called when a key, the thumb's input or the end of a press commits a value. */
	readonly onValueCommitted:
		| ((value: SliderValue, details: SliderRootCommitEventDetails<T>) => void)
		| undefined;
	/** Whether the slider ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The lowest value. @default 0 */
	readonly min: number | undefined;
	/** The highest value. @default 100 */
	readonly max: number | undefined;
	/** The amount a key or the pointer steps by. @default 1 */
	readonly step: number | undefined;
	/** The amount Page Up, Page Down and Shift with an arrow step by. @default 10 */
	readonly largeStep: number | undefined;
	/** The steps a range keeps between neighbouring thumbs. @default 0 */
	readonly minStepsBetweenValues: number | undefined;
	/** The slider's axis. @default "horizontal" */
	readonly orientation: Orientation | undefined;
	/** What a dragged thumb does to its neighbours. @default "push" */
	readonly thumbCollisionBehavior: SliderThumbCollisionBehavior | undefined;
	/** How the thumbs sit at the control's ends. @default "center" */
	readonly thumbAlignment: SliderThumbAlignment | undefined;
	/** The slider's own name, used when its Field has none. */
	readonly name: string | undefined;
	/** The id of the form the thumbs' inputs belong to, when it isn't their ancestor. */
	readonly form: string | undefined;
	/** How the values are formatted. */
	readonly format: NumberFormatOptions | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
	/** The root's own `aria-labelledby`. */
	readonly ariaLabelledBy: string | undefined;
	/** Whether the slider's text runs right to left. */
	readonly rtl: boolean;
}

/** What a slider is given once, when it is built. */
export interface SliderStoreDeps<T extends PlatformTypes> {
	/** The `value` binding. */
	readonly value: Bound<SliderValue | undefined>;
	/** The field the slider is in: `NULL_FIELD` outside a Field. */
	readonly field: FieldRootView<T>;
	/** The fieldset around the slider: disabling it disables the slider. `NULL_FIELDSET` outside one. */
	readonly fieldset: FieldsetView;
	/** The labelable the slider is in: `NULL_LABELABLE` outside one. */
	readonly labelable: LabelableView;
	/** The platform: order sorts the thumbs, focus and scheduler follow a drag, locale formats. */
	readonly platform: Pick<Platform<T>, "order" | "focus" | "scheduler" | "locale">;
	/**
	 * The event `onValueChange` receives for a change: the platform's event carrying the value and
	 * name for form libraries (web: a copy whose `target` is `{ value, name }`). The change details
	 * carry this copy from then on, never the original event.
	 */
	readonly formEvent: <E>(event: E, value: SliderValue, name: string | undefined) => E;
}

/** The Slider.Thumb props the store reads. */
export interface SliderThumbStoreProps {
	/** The `disabled` prop: the thumb is disabled with it or with its slider. */
	readonly disabled: boolean | undefined;
	/** The `index` prop: the thumb's place among a range's thumbs. */
	readonly index?: number | undefined;
}

/** What a thumb is given once, when it is built. */
export interface SliderThumbStoreDeps<T extends PlatformTypes> {
	/** The slider the thumb belongs to. */
	readonly slider: SliderStore<T>;
	/** The input's id in a range slider, and outside a labelable. */
	readonly defaultInputId: string;
}
