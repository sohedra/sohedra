import type { NumberFormatOptions } from "../kernel/index.js";

/**
 * The number format options the number jobs read, beyond the platform's `NumberFormatOptions`:
 * units, currencies, numbering systems and the rounding options of `Intl.NumberFormat` v3.
 * `Intl.NumberFormatOptions` is assignable; the rest passes through to the platform untouched.
 */
export interface NumberFormatOptionsWithRounding extends NumberFormatOptions {
	/** As `Intl.NumberFormat`'s `unit`. */
	readonly unit?: string | undefined;
	/** As `Intl.NumberFormat`'s `currency`. */
	readonly currency?: string | undefined;
	/** As `Intl.NumberFormat`'s `currencyDisplay`. */
	readonly currencyDisplay?: string | undefined;
	/** As `Intl.NumberFormat`'s `numberingSystem`. */
	readonly numberingSystem?: string | undefined;
	/** As `Intl.NumberFormat`'s `currencySign`. */
	readonly currencySign?: string | undefined;
	/** As `Intl.NumberFormat`'s `signDisplay`. */
	readonly signDisplay?: string | undefined;
	/** As `Intl.NumberFormat`'s `useGrouping`. */
	readonly useGrouping?: unknown;
	/** As `Intl.NumberFormat`'s `roundingIncrement`. */
	readonly roundingIncrement?: number | undefined;
	/** As `Intl.NumberFormat`'s `roundingPriority`. */
	readonly roundingPriority?: string | undefined;
}

/** What a locale and format render, and what a user may type into a field that shows them. */
export interface NumberLocaleDetails {
	/** The first symbol of each part type the format renders (`currency`, `percentSign`…). */
	readonly symbols: { readonly [type: string]: string | undefined };
	/** The format's decimal separator, else `"."`. */
	readonly decimal: string;
	/** The format's group separator, if it groups. */
	readonly group: string | undefined;
	/** Every decimal separator the locale's formats render. */
	readonly decimals: readonly string[];
	/** Every group separator the locale's formats render. */
	readonly groups: ReadonlySet<string>;
	/** The locale's digits from 0 up, then those of the format's numbering system. */
	readonly digits: readonly string[];
	/** The non-digit characters a user may type when negatives can't be entered. */
	readonly keys: string;
	/** The same, with minus signs, and parentheses for an accounting format. */
	readonly signedKeys: string;
	/** The currency, unit and word labels the format renders, longest first. */
	readonly labels: readonly string[];
}

/** What {@link toValidatedNumber} applies to a value. */
export interface NumberValidation {
	/** The signed step that produced the value, or `undefined` for a value that wasn't stepped. */
	readonly step: number | undefined;
	/** The lowest value, or the lowest safe integer. */
	readonly minWithDefault: number;
	/** The highest value, or the highest safe integer. */
	readonly maxWithDefault: number;
	/** The snapping base: `min`, else `0`. */
	readonly minWithZeroDefault: number;
	/** The format whose rounding options round the value. */
	readonly format: NumberFormatOptionsWithRounding | undefined;
	/** Whether a step snaps to the grid of `step` from the snapping base. */
	readonly snapOnStep: boolean;
	/** A small (alt-key) step: snaps to the nearest grid point instead of directionally. */
	readonly small: boolean;
	/** Whether the value is clamped to the range. */
	readonly shouldClamp: boolean;
	/** The value the step moved from: whole steps from it move in exact decimals. */
	readonly previousValue?: number | undefined;
	/** How many steps of `step` moved from `previousValue`: any amount for a scrub. @default 1 */
	readonly steps?: number | undefined;
}
