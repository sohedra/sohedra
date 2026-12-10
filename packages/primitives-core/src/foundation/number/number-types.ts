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
