// Number: formatting and parsing through the platform's locale service, where a value sits in a range, and how it snaps to a step grid and is made valid.
export { getDecimalPrecision } from "./number-decimal.js";
export { formatNumber } from "./number-format.js";
export {
	ANY_MINUS_DETECT_RE,
	FORMAT_CONTROL_DETECT_RE,
	getNumberLocaleDetails,
	isNumeralChar,
	parseNumber,
	SIGN_RE,
} from "./number-parse.js";
export { clamp, percentInRange, valueToPercent } from "./number-range.js";
export {
	hasNumberFormatRoundingOptions,
	removeFloatingPointErrors,
	roundValueToStep,
	toValidatedNumber,
} from "./number-step.js";
export type {
	NumberFormatOptionsWithRounding,
	NumberLocaleDetails,
	NumberValidation,
} from "./number-types.js";
