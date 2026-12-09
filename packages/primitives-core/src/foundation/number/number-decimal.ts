// A number's decimal places, and moving its decimal point without binary rounding.

/** The number of fraction digits `value` has (`1e-8` has 8). */
export function getDecimalPrecision(value: number): number {
	if (Number.isInteger(value)) {
		return 0;
	}
	const [coefficient = "", exponent = "0"] = String(value).split("e");
	return Math.max(0, (coefficient.split(".")[1]?.length ?? 0) - Number(exponent));
}

/** `value` with its decimal point moved by `exponentDelta` places, through its decimal text. */
export function shiftDecimal(value: number, exponentDelta: number): number {
	if (exponentDelta === 0) {
		return value;
	}
	const [coefficient = "", exponent = "0"] = String(value).split("e");
	return Number(`${coefficient}e${Number(exponent) + exponentDelta}`);
}
