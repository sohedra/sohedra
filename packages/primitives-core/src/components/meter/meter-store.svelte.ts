import {
	ClaimedValue,
	type NumberFormatOptions,
	type Platform,
	type PlatformTypes,
} from "../../foundation/kernel/index.js";
import { clamp, percentInRange } from "../../foundation/number/index.js";
import type { MeterRootState, MeterStoreProps, MeterStoreDeps } from "./meter-types.js";

const PERCENT: NumberFormatOptions = { style: "percent" };

/** A meter's value in its range, normalized and formatted for its parts. */
export class MeterStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => MeterStoreProps;
	readonly #platform: Pick<Platform<T>, "locale">;

	// 2. Owned objects
	/**
	 * The id of the label naming the meter: claimed by Meter.Label, and assumed in the first render
	 * (a label renders inside the root).
	 */
	readonly labelId: ClaimedValue<string>;

	// 3. State. `$derived.by` because `#props` is assigned in the constructor, after these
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
