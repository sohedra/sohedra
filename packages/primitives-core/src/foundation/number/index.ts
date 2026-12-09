// Number: formatting and parsing through the platform's locale service, where a value sits in a range, and how it snaps to a step grid and is made valid.
export { getDecimalPrecision } from "./number-decimal.js";
export { formatNumber } from "./number-format.js";
export {
	ANY_MINUS_DETECT_RE,
	FORMAT_CONTROL_DETECT_RE,
	getNumberLocaleDetails,
	isNumeralChar,
	type NumberLocaleDetails,
	parseNumber,
	SIGN_RE,
} from "./number-parse.js";
export { clamp, percentInRange, valueToPercent } from "./number-range.js";
export {
	hasNumberFormatRoundingOptions,
	type NumberValidation,
	removeFloatingPointErrors,
	roundValueToStep,
	toValidatedNumber,
} from "./number-step.js";
export type { NumberFormatOptionsWithRounding } from "./number-types.js";
