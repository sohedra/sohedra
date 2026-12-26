import ProgressIndicator from "./progress-indicator.svelte";
import ProgressLabel from "./progress-label.svelte";
import ProgressRoot from "./progress-root.svelte";
import ProgressTrack from "./progress-track.svelte";
import type {
	ProgressIndicatorProps,
	ProgressIndicatorState,
	ProgressLabelProps,
	ProgressLabelState,
	ProgressRootProps,
	ProgressRootState,
	ProgressTrackProps,
	ProgressTrackState,
	ProgressValueProps,
	ProgressValueState,
} from "./progress-types.js";
import ProgressValue from "./progress-value.svelte";

export type { ProgressStatus as Status } from "./progress-types.js";

/**
 * Groups all parts of the progress bar and provides the task completion status to screen readers.
 * Renders a `<view>` element.
 */
export const Root = ProgressRoot;
export declare namespace Root {
	export type Props = ProgressRootProps;
	export type State = ProgressRootState;
}

/** Contains the progress bar indicator. Renders a `<view>` element. */
export const Track = ProgressTrack;
export declare namespace Track {
	export type Props = ProgressTrackProps;
	export type State = ProgressTrackState;
}

/** Visualizes the completion status of the task. Renders a `<view>` element. */
export const Indicator = ProgressIndicator;
export declare namespace Indicator {
	export type Props = ProgressIndicatorProps;
	export type State = ProgressIndicatorState;
}

/** A text element displaying the current value. Renders a `<text>` element. */
export const Value = ProgressValue;
export declare namespace Value {
	export type Props = ProgressValueProps;
	export type State = ProgressValueState;
}

/** An accessible label for the progress bar. Renders a `<view>` element. */
export const Label = ProgressLabel;
export declare namespace Label {
	export type Props = ProgressLabelProps;
	export type State = ProgressLabelState;
}
