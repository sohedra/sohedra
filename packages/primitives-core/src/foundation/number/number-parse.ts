import type { LocaleService } from "../kernel/index.js";
import type { NumberFormatOptionsWithRounding } from "./number-types.js";

// Han numerals in digit order, with both zero forms first ('零' at 0, '〇' at 1), so a
// character's digit value is `max(indexOf - 1, 0)`.
const HAN_NUMERALS = "零〇一二三四五六七八九";

// Arabic-Indic (U+0660–0669), Persian (U+06F0–06F9) and fullwidth (U+FF10–FF19) digits are
// contiguous ranges whose bases are divisible by 16, so `charCode % 16` is the digit value.
const NON_ASCII_DIGIT_RE = /[٠-٩۰-۹０-９]/g;
const HAN_RE = /[零〇一二三四五六七八九]/g;

/** Percent signs users type or paste: ASCII, Arabic, fullwidth and small. */
export const PERCENTAGES: readonly string[] = ["%", "٪", "％", "﹪"];
/** Permille signs: Latin and Arabic. */
export const PERMILLE: readonly string[] = ["‰", "؉"];

// Fullwidth punctuation common in CJK input.
const FULLWIDTH_DECIMAL = "．";
const FULLWIDTH_GROUP = "，";

const PERCENT_RE = /[%٪％﹪]/;
const PERMILLE_RE = /[‰؉]/;
const PERCENT_GLOBAL_RE = /[%٪％﹪]/g;
const PERMILLE_GLOBAL_RE = /[‰؉]/g;

// Non-global, so `test` has no `lastIndex` side effects. Arabic-Indic and Persian digits share
// one: both resolve to the `ar` locale heuristic.
const ARABIC_PERSIAN_DETECT_RE = /[٠-٩۰-۹]/;
const HAN_DETECT_RE = /[零〇一二三四五六七八九]/;

const ANY_NUMERAL_DETECT_RE = /[0-9٠-٩۰-۹０-９零〇一二三四五六七八九]/;

/** Whether `char` is a digit in any numeral system the parser accepts. */
export function isNumeralChar(char: string): boolean {
	return ANY_NUMERAL_DETECT_RE.test(char);
}

/** Separators accepted in every locale (ASCII, fullwidth and Arabic decimal and group signs). */
export const BASE_NON_NUMERIC_SYMBOLS: readonly string[] = [
	".",
	",",
	FULLWIDTH_DECIMAL,
	FULLWIDTH_GROUP,
	"٫",
	"٬",
];
/** A space-like character (some locales group with a narrow no-break space). */
export const SPACE_SEPARATOR_RE = /\p{Zs}/u;
/**
 * Format and bidi control characters (the marks RTL locales put around exponent and currency
 * signs). The parser strips them, so input validation treats them as ignorable.
 */
export const FORMAT_CONTROL_DETECT_RE = /\p{Cf}/u;
const FORMAT_CONTROL_GLOBAL_RE = /\p{Cf}/gu;
/** Plus signs: ASCII, fullwidth and small. */
export const PLUS_SIGNS_WITH_ASCII: readonly string[] = ["+", "＋", "﹢"];
/** Minus signs: ASCII, the minus sign, fullwidth, dashes and small. */
export const MINUS_SIGNS_WITH_ASCII: readonly string[] = ["-", "−", "－", "‒", "–", "—", "﹣"];

/** Every minus sign in a text, for replacing. */
export const ANY_MINUS_RE = /[-−－‒–—﹣]/gu;
/** Every plus sign in a text, for replacing. */
export const ANY_PLUS_RE = /[+＋﹢]/gu;
/** Whether a text holds a minus sign. */
export const ANY_MINUS_DETECT_RE = /[-−－‒–—﹣]/;
/** Whether a text holds a plus sign. */
export const ANY_PLUS_DETECT_RE = /[+＋﹢]/;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function shiftDecimal(value: number, exponentDelta: number): number {
	const [coefficient, exponent = "0"] = String(value).split("e");
	return Number(`${coefficient}e${Number(exponent) + exponentDelta}`);
}

/**
 * A value with a grouping separator and a fraction, so the formatter emits every part a locale
 * and format render (group, decimal, currency, unit, literal, exponent…).
 */
const SAMPLE_FORMAT_NUMBER = 11111.1;

/** One part of a formatted number (web: `Intl.NumberFormatPart`). */
export interface NumberFormatPart {
	readonly type: string;
	readonly value: string;
}

/** The parts of a sample number formatted for `locales` and `options`: every symbol they render. */
export function getFormatParts(
	locale: LocaleService,
	locales?: unknown,
	options?: NumberFormatOptionsWithRounding,
): readonly NumberFormatPart[] {
	return locale.numberFormat(locales, options).formatToParts(SAMPLE_FORMAT_NUMBER);
}

/** The symbols a locale and format render, by part type, with the locale's decimal separator. */
export type NumberLocaleDetails = { readonly [type: string]: string | undefined } & {
	readonly decimal: string;
};

/** Each part type's symbol for `locales` and `options`, and the locale's decimal separator. */
export function getNumberLocaleDetails(
	locale: LocaleService,
	locales?: unknown,
	options?: NumberFormatOptionsWithRounding,
): NumberLocaleDetails {
	const result: Record<string, string | undefined> = {};
	for (const part of getFormatParts(locale, locales, options)) {
		result[part.type] = part.value;
	}
	// An integer format renders no decimal separator: take the plain locale formatter's, which is
	// the same for every format style of the locale.
	let decimal = ".";
	for (const part of locale.numberFormat(locales).formatToParts(0.1)) {
		if (part.type === "decimal") {
			decimal = part.value;
		}
	}
	return { ...result, decimal };
}

/**
 * Whether the parts of dot-separated digits before the last dot are groups: one to three digits,
 * then three each, as every locale that groups with a dot writes them.
 */
function isGroupedByDots(parts: readonly string[]): boolean {
	const groups = parts.slice(0, -1);
	return groups.every((part, index) => (index === 0 ? /^\d{1,3}$/ : /^\d{3}$/).test(part));
}

/**
 * Parses text formatted for `locales` and `options` (or typed by a user) into a number: group and
 * decimal separators, currency and unit labels, percent and permille signs, exponents, leading
 * or trailing signs, and Arabic-Indic, Persian, fullwidth and Han numerals. `null` when it
 * doesn't parse to a finite number.
 */
export function parseNumber(
	locale: LocaleService,
	formattedNumber: string,
	locales?: unknown,
	options?: NumberFormatOptionsWithRounding,
): number | null {
	let input = formattedNumber.replace(FORMAT_CONTROL_GLOBAL_RE, "").trim();
	input = input.replace(ANY_MINUS_RE, "-").replace(ANY_PLUS_RE, "+");

	let isNegative = false;
	// Strips a leading ("-12") or trailing ("12-") sign, recording negativity.
	const takeSign = (_match: string, sign: string) => {
		if (sign === "-") {
			isNegative = true;
		}
		return "";
	};
	input = input.replace(/([+-])\s*$/, takeSign).replace(/^\s*([+-])/, takeSign);

	// Without a locale, digits of another numeral system pick their locale.
	let computedLocale = locales;
	if (computedLocale === undefined) {
		if (ARABIC_PERSIAN_DETECT_RE.test(input)) {
			computedLocale = "ar";
		} else if (HAN_DETECT_RE.test(input)) {
			computedLocale = "zh";
		}
	}

	const { group, decimal, currency, exponentSeparator } = getNumberLocaleDetails(
		locale,
		computedLocale,
		options,
	);

	// Every unit part (e.g. "km/h").
	const unitParts = locale
		.numberFormat(computedLocale, options)
		.formatToParts(1)
		.filter((part) => part.type === "unit")
		.map((part) => escapeRegExp(part.value));
	const unitRegex = unitParts.length ? new RegExp(unitParts.join("|"), "g") : null;

	let groupRegex: RegExp | null = null;
	if (group) {
		if (/\p{Zs}/u.test(group)) {
			// A space-like group separator: every space-like character is one.
			groupRegex = /\p{Zs}/gu;
		} else if (group === "'" || group === "’") {
			// Environments format with either the ASCII or the curly apostrophe.
			groupRegex = /['’]/g;
		} else {
			groupRegex = new RegExp(escapeRegExp(group), "g");
		}
	}

	const replacements: [RegExp | null, string | ((match: string) => string)][] = [
		[groupRegex, ""],
		[new RegExp(escapeRegExp(decimal), "g"), "."],
		// Fullwidth and Arabic punctuation.
		[/[．٫]/g, "."],
		[/[，٬]/g, ""],
		// Currency and unit labels.
		[currency ? new RegExp(escapeRegExp(currency), "g") : null, ""],
		[unitRegex, ""],
		[PERCENT_GLOBAL_RE, ""],
		[PERMILLE_GLOBAL_RE, ""],
		[exponentSeparator ? new RegExp(escapeRegExp(exponentSeparator), "g") : null, "e"],
		// Other numeral systems to ASCII digits.
		[NON_ASCII_DIGIT_RE, (char) => String(char.charCodeAt(0) % 16)],
		[HAN_RE, (char) => String(Math.max(HAN_NUMERALS.indexOf(char) - 1, 0))],
	];

	let unformatted = input;
	for (const [regex, replacement] of replacements) {
		if (regex) {
			unformatted = unformatted.replace(regex, replacement as string);
		}
	}

	// Mixed-locale input (`1.234.567.89` pasted into an en-US field): the last '.' is the decimal
	// separator and the others are group separators, so they must sit where groups end. A run of
	// dots is a typo and counts as one.
	const dotParts = unformatted.replace(/\.{2,}/g, ".").split(".");
	if (dotParts.length > 2 && !isGroupedByDots(dotParts)) {
		return null;
	}
	unformatted =
		dotParts.length > 1
			? `${dotParts.slice(0, -1).join("")}.${dotParts[dotParts.length - 1]}`
			: unformatted;

	if (/^[-+]?Infinity$/i.test(input) || input.indexOf("∞") !== -1) {
		return null;
	}

	let num = parseFloat((isNegative ? "-" : "") + unformatted);

	const style = options?.style;
	const isUnitPercent = style === "unit" && options?.unit === "percent";
	const hasPercentSymbol = PERCENT_RE.test(formattedNumber) || style === "percent";
	const hasPermilleSymbol = PERMILLE_RE.test(formattedNumber);

	if (hasPermilleSymbol) {
		num = shiftDecimal(num, -3);
	} else if (!isUnitPercent && hasPercentSymbol) {
		num = shiftDecimal(num, -2);
	}

	return Number.isFinite(num) ? num : null;
}
