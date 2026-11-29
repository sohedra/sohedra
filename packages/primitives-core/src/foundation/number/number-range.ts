/** `value` limited to `[min, max]`. */
export function clamp(
	value: number,
	min: number = Number.MIN_SAFE_INTEGER,
	max: number = Number.MAX_SAFE_INTEGER,
): number {
	return Math.max(min, Math.min(value, max));
}

/** Where `value` sits in `[min, max]`, as a percentage (not clamped; `NaN` when min equals max). */
export function valueToPercent(value: number, min: number, max: number): number {
	return ((value - min) * 100) / (max - min);
}

/**
 * `value`'s position in `[min, max]` as a `0`–`100` percentage, clamped to those bounds: `0` when
 * it can't be placed (`NaN`, or min equal to max).
 */
export function percentInRange(value: number, min: number, max: number): number {
	const raw = valueToPercent(value, min, max);
	return clamp(Number.isNaN(raw) ? 0 : raw, 0, 100);
}
