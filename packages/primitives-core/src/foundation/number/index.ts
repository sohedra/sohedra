// Number: formatting and parsing through the platform's locale service, where a value sits in a range, and how it snaps to a step grid and is made valid.
export { formatNumber } from "./number-format.js";
export {
	ANY_MINUS_DETECT_RE,
	ANY_MINUS_RE,
	ANY_PLUS_DETECT_RE,
	ANY_PLUS_RE,
	BASE_NON_NUMERIC_SYMBOLS,
	FORMAT_CONTROL_DETECT_RE,
	getFormatParts,
	getNumberLocaleDetails,
	isNumeralChar,
	MINUS_SIGNS_WITH_ASCII,
	type NumberFormatPart,
	type NumberLocaleDetails,
	parseNumber,
	PERCENTAGES,
	PERMILLE,
	PLUS_SIGNS_WITH_ASCII,
	SPACE_SEPARATOR_RE,
} from "./number-parse.js";
export { clamp, percentInRange, valueToPercent } from "./number-range.js";
export {
	getDecimalPrecision,
	hasNumberFormatRoundingOptions,
	type NumberValidation,
	removeFloatingPointErrors,
	roundValueToStep,
	toValidatedNumber,
} from "./number-step.js";
export type { NumberFormatOptionsWithRounding } from "./number-types.js";
