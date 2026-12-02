import type { LocaleService } from "../kernel/index.js";
import { parseNumber } from "./number-parse.js";
import { clamp } from "./number-range.js";
import type { NumberFormatOptionsWithRounding } from "./number-types.js";

// A relative factor scaled by the step size when snapping (`stepSize * STEP_EPSILON_FACTOR`).
const STEP_EPSILON_FACTOR = 1e-10;
// An absolute cap (in the value's units) on how far floating-point cleanup may move a value.
const MAX_FLOATING_POINT_CLEANUP_DELTA = 1e-10;

/** Whether `format` sets any option that rounds the formatted value. */
export function hasNumberFormatRoundingOptions(format?: NumberFormatOptionsWithRounding): boolean {
	return (
		format?.maximumFractionDigits != null ||
		format?.minimumFractionDigits != null ||
		format?.maximumSignificantDigits != null ||
		format?.minimumSignificantDigits != null ||
		format?.roundingIncrement != null ||
		format?.roundingMode != null ||
		format?.roundingPriority != null
	);
}

/**
 * `value` without binary floating-point noise (`0.1 + 0.2`). With rounding options in `format`,
 * the value as that format rounds it; without, a delta-bounded cleanup to 15 significant digits
 * that never moves the value by more than `1e-10`.
 */
export function removeFloatingPointErrors(
	locale: LocaleService,
	value: number,
	format?: NumberFormatOptionsWithRounding,
): number {
	if (!Number.isFinite(value)) {
		return value;
	}

	if (!format || !hasNumberFormatRoundingOptions(format)) {
		const roundedValue = parseFloat(value.toPrecision(15));
		const cleanupDelta = Math.abs(roundedValue - value);
		// The relative epsilon alone is too permissive at large magnitudes: from the 2^19 binade up,
		// a single ULP exceeds the absolute cap, so noise there is left rather than risk real digits.
		const cleanupTolerance = Math.min(
			Number.EPSILON * Math.max(1, Math.abs(value)),
			MAX_FLOATING_POINT_CLEANUP_DELTA,
		);
		return cleanupDelta <= cleanupTolerance ? roundedValue : value;
	}

	const formatter = locale.numberFormat("en-US", {
		...format,
		// These options alter only display decoration, not numeric rounding.
		signDisplay: "auto",
		currencySign: "standard",
		notation: format.notation === "compact" ? "standard" : format.notation,
		useGrouping: false,
	} as NumberFormatOptionsWithRounding);
	const roundedText = formatter.format(value);
	const roundedValue = parseNumber(locale, roundedText, "en-US", format);

	if (roundedValue === null) {
		return value;
	}
	return formatter.format(roundedValue) === roundedText ? roundedValue : value;
}

/**
 * Snaps `value` to the grid `base + k * |step|`: to the nearest point with `nearest`, else in
 * `step`'s direction (up for a positive step, down for a negative one).
 */
function snapToStep(value: number, base: number, step: number, nearest: boolean): number {
	const stepSize = Math.abs(step);
	const direction = Math.sign(step);
	const tolerance = stepSize * STEP_EPSILON_FACTOR * direction;
	const rawSteps = value - base + tolerance;

	if (nearest) {
		return base + Math.round(rawSteps / step) * step;
	}

	const snappedSteps =
		direction > 0 ? Math.floor(rawSteps / stepSize) : Math.ceil(rawSteps / stepSize);
	return base + snappedSteps * stepSize;
}

/** What {@link toValidatedNumber} applies to a value. */
export interface NumberValidation {
	/** The signed step that produced the value, or `undefined` for a value that wasn't stepped. */
	readonly step: number | undefined;
	readonly minWithDefault: number;
	readonly maxWithDefault: number;
	/** The snapping base when there is no `min`: `min`, else `0`. */
	readonly minWithZeroDefault: number;
	readonly format: NumberFormatOptionsWithRounding | undefined;
	readonly snapOnStep: boolean;
	/** A small (alt-key) step: snaps to the nearest grid point instead of directionally. */
	readonly small: boolean;
	readonly shouldClamp: boolean;
}

/**
 * A proposed value made valid: snapped to the step grid (with `snapOnStep`), clamped to the
 * range (with `shouldClamp`) and, for stepped values or a rounding format, cleaned of
 * floating-point noise. `null` stays `null`.
 */
export function toValidatedNumber(
	locale: LocaleService,
	value: number | null,
	validation: NumberValidation,
): number | null {
	if (value === null) {
		return value;
	}
	const { step, minWithDefault, maxWithDefault, format, shouldClamp } = validation;

	let nextValue = value;

	if (step != null && validation.snapOnStep && step !== 0) {
		const base =
			validation.small || minWithDefault === Number.MIN_SAFE_INTEGER
				? validation.minWithZeroDefault
				: minWithDefault;
		// Snap before clamping, so a boundary off the grid stays reachable.
		nextValue = snapToStep(nextValue, base, step, validation.small);
	}

	// Clamp before rounding (a value just outside a fractional bound comes in first), and again
	// after, in case rounding nudged it back out.
	if (shouldClamp) {
		nextValue = clamp(nextValue, minWithDefault, maxWithDefault);
	}

	// A value that wasn't stepped carries no arithmetic noise: keep every digit.
	if (step == null && !hasNumberFormatRoundingOptions(format)) {
		return nextValue;
	}

	const roundedValue = removeFloatingPointErrors(locale, nextValue, format);
	return shouldClamp ? clamp(roundedValue, minWithDefault, maxWithDefault) : roundedValue;
}

/** The number of fraction digits `num` has (`1e-8` has 8). */
export function getDecimalPrecision(num: number): number {
	if (num === 0) {
		return 0;
	}
	// Small numbers stringify in exponent notation (0.00000001 is "1e-8").
	if (Math.abs(num) < 1) {
		const parts = num.toExponential().split("e-");
		const mantissaDecimalPart = parts[0]!.split(".")[1];
		return (mantissaDecimalPart ? mantissaDecimalPart.length : 0) + parseInt(parts[1]!, 10);
	}
	const decimalPart = num.toString().split(".")[1];
	return decimalPart ? decimalPart.length : 0;
}

/** `value` rounded to the nearest point of the grid `min + k * step`, at the grid's precision. */
export function roundValueToStep(value: number, step: number, min: number): number {
	const nearest = Math.round((value - min) / step) * step + min;
	return Number(nearest.toFixed(Math.max(getDecimalPrecision(step), getDecimalPrecision(min))));
}
