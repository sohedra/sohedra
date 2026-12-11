import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import type {
	SliderControlState,
	SliderIndicatorState,
	SliderLabelState,
	SliderRootChangeEventCustomProperties,
	SliderRootChangeEventDetails as PlatformChangeEventDetails,
	SliderRootChangeEventReason,
	SliderRootCommitEventDetails as PlatformCommitEventDetails,
	SliderRootCommitEventReason,
	SliderRootState,
	SliderThumbState,
	SliderTrackState,
	SliderValueState,
} from "@sohedra/primitives-core/slider";
import type { Component, ComponentInternals, Snippet, SvelteComponent } from "svelte";
import type { HTMLAttributes, HTMLOutputAttributes } from "svelte/elements";

import type {
	ConstructorOptions,
	SohedraComponentProps,
	WebTypes,
} from "../../foundation/kernel/index.js";

export type {
	SliderControlState,
	SliderIndicatorState,
	SliderLabelState,
	SliderRootChangeEventCustomProperties,
	SliderRootChangeEventReason,
	SliderRootCommitEventReason,
	SliderRootState,
	SliderThumbState,
	SliderTrackState,
	SliderValueState,
};

/** The details of a value change: why it happened, the thumb, and `cancel()` to refuse it. */
export type SliderRootChangeEventDetails = PlatformChangeEventDetails<WebTypes>;
/**
 * Details of a commit. **Warning**: this is a generic event, not a change event: it can't be
 * canceled.
 */
export type SliderRootCommitEventDetails = PlatformCommitEventDetails<WebTypes>;

/** The value a callback receives: a number for a single-value slider, else the array. */
type CallbackValue<Value> = Value extends number ? number : Value;

export interface SliderRootProps<
	Value extends number | readonly number[] = number | readonly number[],
> extends SohedraComponentProps<HTMLAttributes<HTMLDivElement>, SliderRootState, HTMLDivElement> {
	/**
	 * The value of the slider (`bind:value`). For range sliders, provide an array with one value
	 * per thumb.
	 */
	value?: Value | undefined;
	/**
	 * The uncontrolled value of the slider when it's initially rendered.
	 *
	 * To render a controlled slider, use the `value` prop instead.
	 */
	defaultValue?: Value | undefined;
	/**
	 * Whether the slider should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale. When server rendering, pass the page's locale, so the
	 * server's text matches what the browser shows.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum allowed value of the slider. Should not be equal to min.
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum allowed value of the slider. Should not be equal to max.
	 * @default 0
	 */
	min?: number | undefined;
	/**
	 * The minimum steps between values in a range slider.
	 * @default 0
	 */
	minStepsBetweenValues?: number | undefined;
	/** Identifies the field when a form is submitted. */
	name?: string | undefined;
	/**
	 * Identifies the form that owns the slider inputs.
	 * Useful when the slider is rendered outside the form.
	 */
	form?: string | undefined;
	/**
	 * The component orientation.
	 * @default 'horizontal'
	 */
	orientation?: Orientation | undefined;
	/**
	 * The granularity with which the slider can step through values. (A "discrete" slider.)
	 * The `min` prop serves as the origin for the valid values.
	 * We recommend (max - min) to be evenly divisible by the step.
	 * @default 1
	 */
	step?: number | undefined;
	/**
	 * The granularity with which the slider can step through values when using Page Up/Page Down
	 * or Shift + Arrow Up/Arrow Down.
	 * @default 10
	 */
	largeStep?: number | undefined;
	/**
	 * How the thumb(s) are aligned relative to `Slider.Control` when the value is at `min` or `max`:
	 * - `center`: The center of the thumb is aligned with the control edge
	 * - `edge`: The thumb is inset within the control such that its edge is aligned with the control
	 *   edge
	 * - `edge-client-only`: Same as `edge` but renders after hydration on the client, without the
	 *   script that places the thumbs before hydration
	 * @default 'center'
	 */
	thumbAlignment?: "center" | "edge" | "edge-client-only" | undefined;
	/**
	 * Controls how thumbs behave when they collide during pointer interactions.
	 *
	 * - `'push'` (default): Thumbs push each other without restoring their previous positions when
	 *   dragged back.
	 * - `'swap'`: Thumbs swap places when dragged past each other.
	 * - `'none'`: Thumbs cannot move past each other; excess movement is ignored.
	 *
	 * @default 'push'
	 */
	thumbCollisionBehavior?: "push" | "swap" | "none" | undefined;
	/**
	 * Callback function that is fired when the slider's value changed. Receives the new value as
	 * the first argument; the originating event is available as `eventDetails.event`. The value is
	 * also reflected on `eventDetails.event.target.value` for form integration.
	 *
	 * The `eventDetails.reason` indicates what triggered the change:
	 *
	 * - `'input-change'` when the hidden range input emits a change event (for example, via form
	 *   integration)
	 * - `'track-press'` when the control track is pressed
	 * - `'drag'` while dragging a thumb
	 * - `'keyboard'` for keyboard input
	 * - `'none'` when the change is triggered without a specific interaction
	 */
	onValueChange?:
		| ((value: CallbackValue<Value>, eventDetails: SliderRootChangeEventDetails) => void)
		| undefined;
	/**
	 * Callback function that is fired when a value change is committed. Does not fire if the value
	 * did not change, or if the change was canceled.
	 * **Warning**: This is a generic event, not a change event.
	 *
	 * The `eventDetails.reason` indicates what triggered the commit:
	 *
	 * - `'drag'` while dragging a thumb
	 * - `'track-press'` when the control track is pressed
	 * - `'keyboard'` for keyboard input
	 * - `'input-change'` when the hidden range input emits a change event (for example, via form
	 *   integration)
	 * - `'none'` when the commit occurs without a specific interaction
	 */
	onValueCommitted?:
		| ((value: CallbackValue<Value>, eventDetails: SliderRootCommitEventDetails) => void)
		| undefined;
}

/** Slider.Root as a component type, generic over its value. */
export interface SliderRootComponent {
	new <Value extends number | readonly number[] = number | readonly number[]>(
		options: ConstructorOptions<SliderRootProps<Value>>,
	): SvelteComponent<SliderRootProps<Value>> & { $$bindings?: "value" | "ref" };
	<Value extends number | readonly number[] = number | readonly number[]>(
		this: void,
		internals: ComponentInternals,
		props: SliderRootProps<Value>,
	): ReturnType<Component<SliderRootProps<Value>>>;
	element?: typeof HTMLElement;
	z_$$bindings?: "value" | "ref";
}

export interface SliderControlProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SliderControlState,
	HTMLDivElement
> {}

export interface SliderTrackProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SliderTrackState,
	HTMLDivElement
> {}

export interface SliderIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	SliderIndicatorState,
	HTMLDivElement
> {}

export interface SliderThumbProps extends SohedraComponentProps<
	Omit<HTMLAttributes<HTMLDivElement>, "onblur" | "onfocus" | "onkeydown" | "tabindex">,
	SliderThumbState,
	HTMLDivElement
> {
	/**
	 * Whether the thumb should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/** Forwarded to the `input`. */
	"aria-label"?: string | null | undefined;
	/** Forwarded to the `input`. */
	"aria-labelledby"?: string | null | undefined;
	/** Forwarded to the `input`. */
	"aria-describedby"?: string | null | undefined;
	/**
	 * A string value forwarded to the
	 * [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext)
	 * attribute of the `input`. Ignored when `getAriaValueText` is provided.
	 */
	"aria-valuetext"?: string | null | undefined;
	/**
	 * A function which returns a string value for the
	 * [`aria-label`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-label)
	 * attribute of the `input`.
	 */
	getAriaLabel?: ((index: number) => string) | null | undefined;
	/**
	 * A function which returns a string value for the
	 * [`aria-valuetext`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-valuetext)
	 * attribute of the `input`. This is important for screen reader users.
	 */
	getAriaValueText?:
		| ((formattedValue: string, value: number, index: number) => string)
		| null
		| undefined;
	/**
	 * The index of the thumb which corresponds to the index of its value in the `value` or
	 * `defaultValue` array. Without it, a range's thumb takes its index from its render order, on
	 * the server too.
	 */
	index?: number | undefined;
	/** The nested `input` element (`bind:inputRef`). */
	inputRef?: HTMLInputElement | null | undefined;
	/** A blur handler forwarded to the `input`. */
	onblur?: ((event: FocusEvent & { currentTarget: HTMLInputElement }) => void) | undefined;
	/** A focus handler forwarded to the `input`. */
	onfocus?: ((event: FocusEvent & { currentTarget: HTMLInputElement }) => void) | undefined;
	/** A keydown handler forwarded to the `input`. */
	onkeydown?: ((event: KeyboardEvent & { currentTarget: HTMLInputElement }) => void) | undefined;
	/** Optional tab index attribute forwarded to the `input`. */
	tabindex?: number | undefined;
}

export interface SliderValueProps extends Omit<
	SohedraComponentProps<HTMLOutputAttributes, SliderValueState, HTMLOutputElement>,
	"children"
> {
	/** Replaces the formatted values: receives them, the raw values and the part's state. */
	children?:
		| Snippet<
				[
					{
						formattedValues: readonly string[];
						values: readonly number[];
						state: SliderValueState;
					},
				]
		  >
		| undefined;
}

export interface SliderLabelProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLDivElement>, SliderLabelState, HTMLDivElement>,
	"id"
> {}

/** Where a thumb sits and how it stacks. */
export interface ThumbStyleOptions {
	/** Whether the slider runs from bottom to top. */
	readonly vertical: boolean;
	/** Whether a horizontal slider runs from right to left. */
	readonly rtl: boolean;
	/** Whether the thumb stays inside the control at the ends. */
	readonly inset: boolean;
	/** The thumb's value as a percentage of the range. */
	readonly percent: number;
	/** An inset thumb's measured position, `undefined` until measured. */
	readonly positionPercent: number | undefined;
	/** The thumb's stacking order, `undefined` for none. */
	readonly zIndex: number | undefined;
}
