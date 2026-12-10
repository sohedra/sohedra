import type { LocaleService } from "../kernel/index.js";
import { getDecimalPrecision, shiftDecimal } from "./number-decimal.js";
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

/** `rounded` in place of `value` when they differ by no more than `tolerance` and the cap. */
function cleanWithinTolerance(value: number, tolerance: number, rounded: number): number {
	return Math.abs(rounded - value) <= Math.min(tolerance, MAX_FLOATING_POINT_CLEANUP_DELTA)
		? rounded
		: value;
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
		// The relative epsilon alone is too permissive at large magnitudes: from the 2^19 binade up,
		// a single ULP exceeds the absolute cap, so noise there is left rather than risk real digits.
		return cleanWithinTolerance(
			value,
			Number.EPSILON * Math.max(1, Math.abs(value)),
			Number(value.toPrecision(15)),
		);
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

// The positive remainder: a point's place within a tick, even below the grid's origin.
function modulo(value: number, size: number): number {
	const remainder = value % size;
	return remainder < 0 ? remainder + size : remainder;
}

// An app may hold 7 * 0.1 as 0.7000000000000001: the shorter decimal comes back only when the
// difference is floating-point noise, negligible next to the step.
function stepOperand(value: number, step: number, places: number, snap: boolean): number {
	if (getDecimalPrecision(value) <= places) {
		return value;
	}
	const tolerance = Math.abs(step) * STEP_EPSILON_FACTOR;
	if (snap) {
		// A price difference can lose digits to cancellation: recover the decimal at the grid's
		// precision before the extra places force an unsafe integer scale.
		const rounded = shiftDecimal(Math.round(shiftDecimal(value, places)), -places);
		return cleanWithinTolerance(value, tolerance, rounded);
	}
	return cleanWithinTolerance(
		value,
		Math.min(Number.EPSILON * Math.abs(value), tolerance),
		Number(value.toPrecision(15)),
	);
}

// The signed step makes the snap directional, and breaks a nearest tie in the step's direction.
function snapDistance(distance: number, step: number, nearest: boolean): number {
	return (nearest ? Math.round : Math.floor)(distance / step) * step;
}

/**
 * `steps` whole steps of `step` from `previousValue` in decimal (integers with the decimal point
 * shifted), snapped to the grid at `base` when there is one; `undefined` when one isn't safe.
 */
function stepExactly(
	previousValue: number,
	steps: number,
	step: number,
	base: number | undefined,
	nearest: boolean,
): number | undefined {
	const stepPlaces = getDecimalPrecision(step);
	const gridBase = stepOperand(base ?? 0, step, stepPlaces, false);
	const gridPlaces = Math.max(stepPlaces, getDecimalPrecision(gridBase));
	const previous = stepOperand(previousValue, step, gridPlaces, base !== undefined && !nearest);
	const places = Math.max(getDecimalPrecision(previous), gridPlaces);

	const start = shiftDecimal(previous, places);
	const stride = shiftDecimal(step, places);
	const origin = shiftDecimal(gridBase, places);
	const delta = steps * stride;
	let result = start + delta;
	if (![start, stride, origin, delta, result].every(Number.isSafeInteger)) {
		return undefined;
	}

	if (base !== undefined) {
		const size = Math.abs(stride);
		// Both are reduced first: the distance between two safe integers can be unsafe.
		const offset = modulo(result, size) - modulo(origin, size);
		result += snapDistance(offset, stride, nearest) - offset;
	}
	return Number.isSafeInteger(result) ? shiftDecimal(result, -places) : undefined;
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

/**
 * A proposed value made valid. A value stepped from `previousValue` by whole steps moves there in
 * exact decimals; otherwise it snaps to the step grid (with `snapOnStep`) in floating point. Then
 * it is clamped to the range (with `shouldClamp`) and, after a floating-point step or for a
 * rounding format, cleaned of floating-point noise. `null` stays `null`.
 */
export function toValidatedNumber(
	locale: LocaleService,
	value: number | null,
	validation: NumberValidation,
): number | null {
	if (value === null) {
		return value;
	}
	const { step, minWithDefault, maxWithDefault, format, shouldClamp, small } = validation;
	const previousValue = validation.previousValue;
	const steps = validation.steps ?? 1;
	const base = validation.snapOnStep ? validation.minWithZeroDefault : undefined;
	const wholeMove = previousValue !== undefined && Number.isInteger(steps);
	const exactValue =
		step && wholeMove ? stepExactly(previousValue, steps, step, base, small) : undefined;

	let nextValue =
		exactValue ??
		(step && base !== undefined
			? base + snapDistance(value - base + step * STEP_EPSILON_FACTOR, step, small)
			: value);

	// Clamp before rounding (a value just outside a fractional bound comes in first), and again
	// after, in case rounding nudged it back out.
	if (shouldClamp) {
		nextValue = clamp(nextValue, minWithDefault, maxWithDefault);
	}

	// Only a floating-point step adds noise: cleaning an exact one can drop real digits.
	const explicitRounding = hasNumberFormatRoundingOptions(format);
	if ((step == null || exactValue !== undefined) && !explicitRounding) {
		return nextValue;
	}
	nextValue = removeFloatingPointErrors(locale, nextValue, format);

	// Beyond the safe integer scale, snapping or cleanup can erase or reverse a whole step: the
	// representable move stays. Explicit rounding and the range still win.
	if (
		wholeMove &&
		!explicitRounding &&
		Math.sign(nextValue - previousValue) !== Math.sign(value - previousValue)
	) {
		nextValue = value;
	}
	return shouldClamp ? clamp(nextValue, minWithDefault, maxWithDefault) : nextValue;
}

/** `value` rounded to the nearest point of the grid `min + k * step`, at the grid's precision. */
export function roundValueToStep(value: number, step: number, min: number): number {
	const nearest = Math.round((value - min) / step) * step + min;
	return Number(nearest.toFixed(Math.max(getDecimalPrecision(step), getDecimalPrecision(min))));
}
