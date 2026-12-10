import type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
} from "@sohedra/primitives-core/meter";
import type { Snippet } from "svelte";
import type { HTMLAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
};

/** The props of Meter.Root. */
export interface MeterRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MeterRootState,
	HTMLDivElement
> {
	/**
	 * A string value that provides a user-friendly name for `aria-valuenow`, the current value of
	 * the meter.
	 */
	"aria-valuetext"?: string | null | undefined;
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * A function that returns a string value that provides a human-readable text alternative for
	 * `aria-valuenow`, the current value of the meter.
	 */
	getAriaValueText?: ((formattedValue: string, value: number) => string) | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale. When server rendering, pass the page's locale, so the
	 * server's text matches what the browser shows.
	 */
	locale?: Intl.LocalesArgument | undefined;
	/**
	 * The maximum value
	 * @default 100
	 */
	max?: number | undefined;
	/**
	 * The minimum value
	 * @default 0
	 */
	min?: number | undefined;
	/** The current value. */
	value: number;
}

/** The props of Meter.Track. */
export interface MeterTrackProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MeterTrackState,
	HTMLDivElement
> {}

/** The props of Meter.Indicator. */
export interface MeterIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	MeterIndicatorState,
	HTMLDivElement
> {}

/** The props of Meter.Value. */
export interface MeterValueProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLSpanElement>, MeterValueState, HTMLSpanElement>,
	"children"
> {
	/** Replaces the formatted value: receives it, the raw value and the part's state. */
	children?:
		| Snippet<[{ formattedValue: string; value: number; state: MeterValueState }]>
		| undefined;
}

/** The props of Meter.Label. */
export interface MeterLabelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	MeterLabelState,
	HTMLSpanElement
> {}
