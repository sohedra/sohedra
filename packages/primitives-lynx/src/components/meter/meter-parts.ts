import MeterIndicator from "./meter-indicator.svelte";
import MeterLabel from "./meter-label.svelte";
import MeterRoot from "./meter-root.svelte";
import MeterTrack from "./meter-track.svelte";
import type {
	MeterIndicatorProps,
	MeterIndicatorState,
	MeterLabelProps,
	MeterLabelState,
	MeterRootProps,
	MeterRootState,
	MeterTrackProps,
	MeterTrackState,
	MeterValueProps,
	MeterValueState,
} from "./meter-types.js";
import MeterValue from "./meter-value.svelte";

/**
 * Groups all parts of the meter and provides the value for screen readers. Renders a `<view>`
 * element.
 */
export const Root = MeterRoot;
export declare namespace Root {
	export type Props = MeterRootProps;
	export type State = MeterRootState;
}

/**
 * Contains the meter indicator and represents the entire range of the meter. Renders a `<view>`
 * element.
 */
export const Track = MeterTrack;
export declare namespace Track {
	export type Props = MeterTrackProps;
	export type State = MeterTrackState;
}

/** Visualizes the position of the value along the range. Renders a `<view>` element. */
export const Indicator = MeterIndicator;
export declare namespace Indicator {
	export type Props = MeterIndicatorProps;
	export type State = MeterIndicatorState;
}

/** A text element displaying the current value. Renders a `<text>` element. */
export const Value = MeterValue;
export declare namespace Value {
	export type Props = MeterValueProps;
	export type State = MeterValueState;
}

/** An accessible label for the meter. Renders a `<view>` element. */
export const Label = MeterLabel;
export declare namespace Label {
	export type Props = MeterLabelProps;
	export type State = MeterLabelState;
}
