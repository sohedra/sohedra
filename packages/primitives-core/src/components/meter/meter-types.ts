import type {
	NumberFormatOptions,
	PlatformTypes,
	Platform,
} from "../../foundation/kernel/index.js";

/** The state of Meter.Root, which its `render` snippet, `class` and `style` receive. */
export interface MeterRootState {}
/** Meter.Track's state: the same as the root's. */
export interface MeterTrackState extends MeterRootState {}
/** Meter.Indicator's state: the same as the root's. */
export interface MeterIndicatorState extends MeterRootState {}
/** Meter.Value's state: the same as the root's. */
export interface MeterValueState extends MeterRootState {}
/** Meter.Label's state: the same as the root's. */
export interface MeterLabelState extends MeterRootState {}

/** The Meter.Root props the store reads. */
export interface MeterStoreProps {
	/** The current value. */
	readonly value: number;
	/** The lowest value; `0` when absent. */
	readonly min: number | undefined;
	/** The highest value; `100` when absent. */
	readonly max: number | undefined;
	/** How the value is formatted; absent, it shows as a percentage of the range. */
	readonly format: NumberFormatOptions | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
	/** Gives `aria-valuetext` from the formatted value and the value. */
	readonly getAriaValueText: ((formattedValue: string, value: number) => string) | undefined;
}

/** What a meter is given once, when it is built. */
export interface MeterStoreDeps<T extends PlatformTypes> {
	/** The platform, whose locale service formats the value. */
	readonly platform: Pick<Platform<T>, "locale">;
	/** The id a Meter.Label takes unless it is given one: named from the first render on. */
	readonly labelId: string;
}
