import type {
	ProgressIndicatorState,
	ProgressLabelState,
	ProgressRootState,
	ProgressStatus,
	ProgressTrackState,
	ProgressValueState,
} from "@sohedra/primitives-core/progress";
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	ProgressIndicatorState,
	ProgressLabelState,
	ProgressRootState,
	ProgressStatus,
	ProgressTrackState,
	ProgressValueState,
};

/**
 * The props of Progress.Root. Lynx can't name it by its Label: a screen reader reads its
 * `accessibility-label`.
 */
export interface ProgressRootProps extends SohedraComponentProps<
	LynxElements["view"],
	ProgressRootState
> {
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * Accepts a function which returns a string value that provides a human-readable text
	 * alternative for the current value of the progress bar.
	 */
	getAriaValueText?: ((formattedValue: string, value: number | null) => string) | undefined;
	/**
	 * The language the value is formatted in, as a BCP 47 tag.
	 * Defaults to the one `setLocale` was given.
	 */
	locale?: string | readonly string[] | undefined;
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
	LynxElements["view"],
	ProgressTrackState
> {}

/** The props of Progress.Indicator. */
export interface ProgressIndicatorProps extends SohedraComponentProps<
	LynxElements["view"],
	ProgressIndicatorState
> {}

/** The props of Progress.Value. */
export interface ProgressValueProps extends Omit<
	SohedraComponentProps<LynxElements["text"], ProgressValueState>,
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
	LynxElements["view"],
	ProgressLabelState
> {}
