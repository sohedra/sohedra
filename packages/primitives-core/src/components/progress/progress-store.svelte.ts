import {
	ClaimedValue,
	type NumberFormatOptions,
	type Platform,
	type PlatformTypes,
} from "../../foundation/kernel/index.js";
import { clamp, percentInRange } from "../../foundation/number/index.js";
import type { ProgressRootState, ProgressStatus } from "./progress-types.js";

/** The Progress.Root props the store reads. */
export interface ProgressStoreProps {
	/** The current value; `null` while the task's progress is unknown. */
	readonly value: number | null;
	/** The lowest value; `0` when absent. */
	readonly min: number | undefined;
	/** The highest value; `100` when absent. */
	readonly max: number | undefined;
	/** How the value is formatted; absent, it shows as a percentage of the range. */
	readonly format: NumberFormatOptions | undefined;
	/** The platform's locales argument, forwarded to its formatter untouched. */
	readonly locale: unknown;
	/** Gives `aria-valuetext` from the formatted value and the value. */
	readonly getAriaValueText: ((formattedValue: string, value: number | null) => string) | undefined;
}

/** What a progress bar is given once, when it is built. */
export interface ProgressStoreDeps<T extends PlatformTypes> {
	/** The platform, whose locale service formats the value. */
	readonly platform: Platform<T>;
	/** The id a Progress.Label takes unless it is given one: named from the first render on. */
	readonly labelId: string;
}

const PERCENT: NumberFormatOptions = { style: "percent" };

/** Where a known value sits: its percentage of the range and the value clamped to it. */
interface Determinate {
	readonly percentageValue: number;
	readonly clampedValue: number;
}

/**
 * A task's progress for its parts. A `null` or non-finite value is indeterminate; otherwise one
 * clamped value and percentage keep the status, `aria-valuenow`, the text and the indicator in
 * step for any range.
 */
export class ProgressStore<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => ProgressStoreProps;
	readonly #platform: Platform<T>;

	// 2. Owned objects
	/**
	 * The id of the label naming the progress bar: claimed by Progress.Label, and assumed in the first render
	 * (a label renders inside the root).
	 */
	readonly labelId: ClaimedValue<string>;

	// 3. Public state. `$derived.by` because `#props` is assigned in the constructor, after these
	// initialisers.
	/** The lowest value of the range. */
	readonly min: number = $derived.by(() => this.#props().min ?? 0);
	/** The highest value of the range. */
	readonly max: number = $derived.by(() => this.#props().max ?? 100);
	/** The value as given. */
	readonly value: number | null = $derived.by(() => this.#props().value);

	readonly #determinate: Determinate | null = $derived.by(() => {
		const value = this.value;
		if (value == null || !Number.isFinite(value)) {
			return null;
		}
		return {
			percentageValue: percentInRange(value, this.min, this.max),
			clampedValue: clamp(value, this.min, this.max),
		};
	});

	/** The value as a `0`–`100` percentage of the range; `null` while indeterminate. */
	readonly percentageValue: number | null = $derived(this.#determinate?.percentageValue ?? null);
	/** The value clamped to the range (`aria-valuenow`); `null` while indeterminate. */
	readonly clampedValue: number | null = $derived(this.#determinate?.clampedValue ?? null);
	/** Indeterminate without a value, complete at the maximum, progressing otherwise. */
	readonly status: ProgressStatus = $derived.by(() => {
		if (this.clampedValue === null) {
			return "indeterminate";
		}
		return this.clampedValue === this.max ? "complete" : "progressing";
	});
	/** The state every part renders. */
	readonly state: ProgressRootState = $derived({ status: this.status });
	/** The clamped value with `format`, else the percentage as a percent; `""` while indeterminate. */
	readonly formattedValue: string = $derived.by(() => {
		const determinate = this.#determinate;
		if (determinate === null) {
			return "";
		}
		const { format, locale } = this.#props();
		return format
			? this.#platform.locale.numberFormat(locale, format).format(determinate.clampedValue)
			: this.#platform.locale
					.numberFormat(locale, PERCENT)
					.format(determinate.percentageValue / 100);
	});
	/** What Progress.Value shows: the formatted value, nothing while indeterminate. */
	readonly displayedValue: string | null = $derived(
		this.status === "indeterminate" ? null : this.formattedValue,
	);
	/** What Progress.Value's `children` receive: the formatted value, or "indeterminate". */
	readonly formattedValueArgument: string = $derived(
		this.status === "indeterminate" ? "indeterminate" : this.formattedValue,
	);
	/**
	 * `aria-valuetext`: `getAriaValueText(formattedValue, value)`, else the formatted value, or
	 * "indeterminate progress". Called while rendering, so it runs again when state it reads changes.
	 */
	readonly ariaValueText: string = $derived.by(() => {
		const getAriaValueText = this.#props().getAriaValueText;
		const formatted = this.formattedValue;
		if (getAriaValueText) {
			return getAriaValueText(formatted, this.value);
		}
		return this.status === "indeterminate" ? "indeterminate progress" : formatted;
	});

	/** Pure: reads no context. */
	constructor(props: () => ProgressStoreProps, deps: ProgressStoreDeps<T>) {
		this.#props = props;
		this.#platform = deps.platform;
		this.labelId = new ClaimedValue({ reserved: deps.labelId, expected: () => true });
	}

	// 5. Lifetime
	/** Ends the label's assumption after the first effects. Called once by Progress.Root. */
	connect(): void {
		this.labelId.connect();
	}
}
