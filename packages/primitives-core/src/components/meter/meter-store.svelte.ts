import {
	ClaimedValue,
	type NumberFormatOptions,
	type Platform,
	type PlatformTypes,
} from "../../foundation/kernel/index.js";
import { clamp, percentInRange } from "../../foundation/number/index.js";
import type { MeterRootState } from "./meter-types.js";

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
	readonly platform: Platform<T>;
	/** The id a Meter.Label takes unless it is given one: named from the first render on. */
	readonly labelId: string;
}

const PERCENT: NumberFormatOptions = { style: "percent" };

/** A meter's value in its range, normalized and formatted for its parts. */
export class MeterStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MeterStoreProps;
	readonly #platform: Platform<T>;

	// 2. Owned objects
	/**
	 * The id of the label naming the meter: claimed by Meter.Label, and assumed in the first render
	 * (a label renders inside the root).
	 */
	readonly labelId: ClaimedValue<string>;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** The state every part renders: a meter has none. */
	readonly state: MeterRootState = {};
	/** The lowest value of the range. */
	readonly min: number = $derived.by(() => this.#props().min ?? 0);
	/** The highest value of the range. */
	readonly max: number = $derived.by(() => this.#props().max ?? 100);
	/** The value as given. */
	readonly value: number = $derived.by(() => this.#props().value);
	/** The value as a `0`–`100` percentage of the range, clamped to those bounds. */
	readonly percentageValue: number = $derived.by(() =>
		percentInRange(this.value, this.min, this.max),
	);
	/** The value clamped to the range (`min` for `NaN`): `aria-valuenow`. */
	readonly clampedValue: number = $derived.by(() =>
		clamp(Number.isNaN(this.value) ? this.min : this.value, this.min, this.max),
	);
	/**
	 * The clamped value with `format`, else the percentage as a percent, so the visible and the
	 * spoken text match `aria-valuenow` and the indicator.
	 */
	readonly formattedValue: string = $derived.by(() => {
		const { format, locale } = this.#props();
		return format
			? this.#platform.locale.numberFormat(locale, format).format(this.clampedValue)
			: this.#platform.locale.numberFormat(locale, PERCENT).format(this.percentageValue / 100);
	});
	/**
	 * `aria-valuetext`: `getAriaValueText(formattedValue, value)`, else the formatted value. Called
	 * while rendering, so it runs again when state it reads changes.
	 */
	readonly ariaValueText: string = $derived.by(() => {
		const getAriaValueText = this.#props().getAriaValueText;
		const formatted = this.formattedValue;
		return getAriaValueText ? getAriaValueText(formatted, this.value) : formatted;
	});

	/** Pure: reads no context. */
	constructor(props: () => MeterStoreProps, deps: MeterStoreDeps<T>) {
		this.#props = props;
		this.#platform = deps.platform;
		this.labelId = new ClaimedValue({ reserved: deps.labelId, expected: () => true });
	}

	// 5. Lifetime
	/** Ends the label's assumption after the first effects. Called once by Meter.Root. */
	connect(): void {
		this.labelId.connect();
	}
}
