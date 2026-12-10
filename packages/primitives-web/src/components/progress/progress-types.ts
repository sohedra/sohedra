import type {
	ProgressIndicatorState,
	ProgressLabelState,
	ProgressRootState,
	ProgressStatus,
	ProgressTrackState,
	ProgressValueState,
} from "@sohedra/primitives-core/progress";
import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	ProgressIndicatorState,
	ProgressLabelState,
	ProgressRootState,
	ProgressStatus,
	ProgressTrackState,
	ProgressValueState,
};

/** The props of Progress.Root. */
export interface ProgressRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ProgressRootState,
	HTMLDivElement
> {
	/**
	 * A string value that provides a user-friendly name for `aria-valuenow`, the current value of
	 * the progress bar.
	 */
	"aria-valuetext"?: string | null | undefined;
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * Accepts a function which returns a string value that provides a human-readable text
	 * alternative for the current value of the progress bar.
	 */
	getAriaValueText?: ((formattedValue: string, value: number | null) => string) | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale. When server rendering, pass the page's locale, so the
	 * server's text matches what the browser shows.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum value.
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum value.
	 * @default 0
	 */
	min?: number | undefined;
	/** The current value. The component is indeterminate when value is `null`. */
	value: number | null;
}

/** The props of Progress.Track. */
export interface ProgressTrackProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ProgressTrackState,
	HTMLDivElement
> {}

/** The props of Progress.Indicator. */
export interface ProgressIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	ProgressIndicatorState,
	HTMLDivElement
> {}

/** The props of Progress.Value. */
export interface ProgressValueProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLSpanElement>, ProgressValueState, HTMLSpanElement>,
	"children"
> {
	/**
	 * Replaces the formatted value: receives it ("indeterminate" while indeterminate), the raw
	 * value and the part's state.
	 */
	children?:
		| Snippet<[{ formattedValue: string | null; value: number | null; state: ProgressValueState }]>
		| undefined;
}

/** The props of Progress.Label. */
export interface ProgressLabelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	ProgressLabelState,
	HTMLSpanElement
> {}
