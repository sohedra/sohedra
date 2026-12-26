import type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
} from "@sohedra/primitives-core/meter";
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
};

/**
 * The props of Meter.Root. Lynx can't name it by its Label: a screen reader reads its
 * `accessibility-label`.
 */
export interface MeterRootProps extends SohedraComponentProps<
	LynxElements["view"],
	MeterRootState
> {
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * A function that returns a string value that provides a human-readable text alternative for
	 * `aria-valuenow`, the current value of the meter.
	 */
	getAriaValueText?: ((formattedValue: string, value: number) => string) | undefined;
	/**
	 * The language the value is formatted in, as a BCP 47 tag.
	 * Defaults to the one `setLocale` was given.
	 */
	locale?: string | readonly string[] | undefined;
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
	LynxElements["view"],
	MeterTrackState
> {}

/** The props of Meter.Indicator. */
export interface MeterIndicatorProps extends SohedraComponentProps<
	LynxElements["view"],
	MeterIndicatorState
> {}

/** The props of Meter.Value. */
export interface MeterValueProps extends Omit<
	SohedraComponentProps<LynxElements["text"], MeterValueState>,
	"children"
> {
	/** Replaces the formatted value: receives it, the raw value and the part's state. */
	children?:
		| Snippet<[{ formattedValue: string; value: number; state: MeterValueState }]>
		| undefined;
}

/** The props of Meter.Label. */
export interface MeterLabelProps extends SohedraComponentProps<
	LynxElements["view"],
	MeterLabelState
> {}
