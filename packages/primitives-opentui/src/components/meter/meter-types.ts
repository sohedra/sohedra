import type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
} from "@sohedra/primitives-core/meter";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import type { Snippet } from "svelte";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type {
	MeterIndicatorState,
	MeterLabelState,
	MeterRootState,
	MeterTrackState,
	MeterValueState,
};

/** The props of Meter.Root. A terminal has no accessibility tree (`getAriaValueText`). */
export interface MeterRootProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MeterRootState
> {
	/** Options to format the value. */
	format?: Intl.NumberFormatOptions | undefined;
	/**
	 * The locale used by `Intl.NumberFormat` when formatting the value.
	 * Defaults to the user's runtime locale.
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
	OpenTUIElements["box"],
	MeterTrackState
> {}

/** The props of Meter.Indicator. */
export interface MeterIndicatorProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MeterIndicatorState
> {}

/** The props of Meter.Value. */
export interface MeterValueProps extends Omit<
	SohedraComponentProps<OpenTUIElements["text"], MeterValueState>,
	"children"
> {
	/** Replaces the formatted value: receives it, the raw value and the part's state. */
	children?:
		| Snippet<[{ formattedValue: string; value: number; state: MeterValueState }]>
		| undefined;
}

/** The props of Meter.Label. */
export interface MeterLabelProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	MeterLabelState
> {}
