import SliderControl from "./slider-control.svelte";
import SliderIndicator from "./slider-indicator.svelte";
import SliderLabel from "./slider-label.svelte";
import SliderRoot from "./slider-root.svelte";
import SliderThumb from "./slider-thumb.svelte";
import SliderTrack from "./slider-track.svelte";
import type {
	SliderControlProps,
	SliderControlState,
	SliderIndicatorProps,
	SliderIndicatorState,
	SliderLabelProps,
	SliderLabelState,
	SliderRootChangeEventDetails,
	SliderRootChangeEventReason,
	SliderRootCommitEventDetails,
	SliderRootCommitEventReason,
	SliderRootComponent,
	SliderRootProps,
	SliderRootState,
	SliderThumbProps,
	SliderThumbState,
	SliderTrackProps,
	SliderTrackState,
	SliderValueProps,
	SliderValueState,
} from "./slider-types.js";
import SliderValue from "./slider-value.svelte";

/** Groups all parts of the slider. Renders a `<div>` element. */
export const Root: SliderRootComponent = SliderRoot;
export declare namespace Root {
	export type State = SliderRootState;
	export type Props<Value extends number | readonly number[] = number | readonly number[]> =
		SliderRootProps<Value>;
	export type ChangeEventReason = SliderRootChangeEventReason;
	export type ChangeEventDetails = SliderRootChangeEventDetails;
	export type CommitEventReason = SliderRootCommitEventReason;
	export type CommitEventDetails = SliderRootCommitEventDetails;
}

/** An accessible label that is associated with the slider thumbs. Renders a `<div>` element. */
export const Label = SliderLabel;
export declare namespace Label {
	export type State = SliderLabelState;
	export type Props = SliderLabelProps;
}

/** Displays the current value of the slider as text. Renders an `<output>` element. */
export const Value = SliderValue;
export declare namespace Value {
	export type State = SliderValueState;
	export type Props = SliderValueProps;
}

/** The clickable, interactive part of the slider. Renders a `<div>` element. */
export const Control = SliderControl;
export declare namespace Control {
	export type State = SliderControlState;
	export type Props = SliderControlProps;
}

/**
 * Contains the slider indicator and represents the entire range of the slider. Renders a `<div>`
 * element.
 */
export const Track = SliderTrack;
export declare namespace Track {
	export type State = SliderTrackState;
	export type Props = SliderTrackProps;
}

/**
 * The draggable part of the slider at the tip of the indicator. Renders a `<div>` element and a
 * nested `<input type="range">`.
 */
export const Thumb = SliderThumb;
export declare namespace Thumb {
	export type State = SliderThumbState;
	export type Props = SliderThumbProps;
}

/** Visualizes the current value of the slider. Renders a `<div>` element. */
export const Indicator = SliderIndicator;
export declare namespace Indicator {
	export type State = SliderIndicatorState;
	export type Props = SliderIndicatorProps;
}
