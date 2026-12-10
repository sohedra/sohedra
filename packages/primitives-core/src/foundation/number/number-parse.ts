import type { LocaleService, NumberFormatter } from "../kernel/index.js";
import { shiftDecimal } from "./number-decimal.js";
import type { NumberFormatOptionsWithRounding } from "./number-types.js";

// Han numerals in digit order, with both zero forms first ('零' at 0, '〇' at 1), so a
// character's digit value is `max(indexOf - 1, 0)`.
const HAN_NUMERALS = "零〇一二三四五六七八九";

const PERCENT_RE = /[%٪％﹪]/;
const PERMILLE_RE = /[‰؉]/;

// Non-global, so `test` has no `lastIndex` side effects. Arabic-Indic and Persian digits share
// one: both resolve to the `ar` locale heuristic.
const ARABIC_PERSIAN_DETECT_RE = /[٠-٩۰-۹]/;
const HAN_DETECT_RE = /[零〇一二三四五六七八九]/;

const ANY_NUMERAL_DETECT_RE = /[0-9٠-٩۰-۹０-９零〇一二三四五六七八九]/;

/** Whether `char` is a digit in any numeral system the parser accepts. */
export function isNumeralChar(char: string): boolean {
	return ANY_NUMERAL_DETECT_RE.test(char);
}

const SPACE_SEPARATOR_RE = /\p{Zs}/u;
/**
 * Format and bidi control characters (the marks RTL locales put around exponent and currency
 * signs). The parser strips them, so input validation treats them as ignorable.
 */
export const FORMAT_CONTROL_DETECT_RE = /\p{Cf}/u;
const FORMAT_CONTROL_GLOBAL_RE = /\p{Cf}/gu;

const ANY_MINUS_RE = /[-−－‒–—﹣]/gu;
const ANY_PLUS_RE = /[+＋﹢]/gu;
/** Whether a text holds a minus sign. */
export const ANY_MINUS_DETECT_RE = /[-−－‒–—﹣]/;
/** Whether a text holds a plus or minus sign. */
export const SIGN_RE = /[-−－‒–—﹣+＋﹢]/;
const MINUS_SIGNS = "-−－‒–—﹣";

// The first two samples expose separators in locales that group only large numbers (ee) or
// abbreviate millions (compact de). The others cover plural labels, such as `7 n-acra` in ga and
// `1,01 euro` against `1,02 eura` in bs.
const FORMAT_SAMPLES = [
	1111111.1, 11111.1, 0, 1, 2, 3, 5, 6, 7, 11, 21, 100, 0.02, 1.01, 1.5, 1.49, 1e6,
];
// A sample with every digit and a fraction, for the digits and separators of other formats.
const DIGIT_SAMPLE = 9876543210.1;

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

function readLocaleDetails(
	locale: LocaleService,
	formatter: NumberFormatter,
	locales: unknown,
	options: NumberFormatOptionsWithRounding | undefined,
): NumberLocaleDetails {
	const symbols: Record<string, string | undefined> = {};
	const labels = new Set<string>();
	const digits: string[] = [];
	const groups = new Set<string>();
	const decimals = new Set<string>();
	let keys = ".,．，٫٬+＋﹢";

	function readParts(source: NumberFormatter, sample: number, collectDigits: boolean): void {
		let integer = "";
		for (const { type, value } of source.formatToParts(sample)) {
			symbols[type] ??= value;
			if (type === "decimal") {
				decimals.add(value);
			} else if (type === "group") {
				groups.add(value);
			} else if (
				type === "currency" ||
				type === "unit" ||
				(type === "literal" && /\p{L}/u.test(value))
			) {
				labels.add(value.replace(FORMAT_CONTROL_GLOBAL_RE, ""));
			} else if (collectDigits && type === "integer") {
				integer += value;
			}
			if (type !== "compact") {
				keys += type === "group" && /['’]/.test(value) ? "'’" : value;
			}
		}
		if (collectDigits) {
			digits.unshift(...Array.from(integer).reverse());
		}
	}

	for (const sample of FORMAT_SAMPLES) {
		readParts(formatter, sample, false);
	}
	const displayGroup = symbols.group;

	// Even an ungrouped display takes a grouped amount. A currency can have its own separators:
	// its format first, then the configured and the locale's own digits.
	if (options?.style === "currency") {
		const { style, currency, currencyDisplay, numberingSystem } = options;
		const currencyOptions: NumberFormatOptionsWithRounding = {
			style,
			currency,
			currencyDisplay,
			numberingSystem,
			minimumFractionDigits: 1,
			useGrouping: true,
		};
		readParts(locale.numberFormat(locales, currencyOptions), DIGIT_SAMPLE, false);
	}
	if (options?.numberingSystem) {
		const systemOptions: NumberFormatOptionsWithRounding = {
			numberingSystem: options.numberingSystem,
			useGrouping: true,
		};
		readParts(locale.numberFormat(locales, systemOptions), DIGIT_SAMPLE, true);
	}
	const plainOptions: NumberFormatOptionsWithRounding = { useGrouping: true };
	readParts(locale.numberFormat(locales, plainOptions), DIGIT_SAMPLE, true);

	if (SPACE_SEPARATOR_RE.test(keys)) {
		keys += " ";
	}
	const unit = options?.style === "unit" ? options.unit : undefined;
	if (options?.style === "percent" || unit === "percent") {
		keys += "%٪％﹪";
	}
	if (options?.style === "percent" || unit === "permille") {
		keys += "‰؉";
	}
	// A minus in an exponent or a label makes every minus sign typeable.
	if (ANY_MINUS_DETECT_RE.test(keys)) {
		keys += MINUS_SIGNS;
	}

	return {
		symbols,
		decimal: symbols.decimal ?? ".",
		group: displayGroup,
		decimals: Array.from(decimals),
		groups,
		digits,
		keys,
		signedKeys: keys + MINUS_SIGNS + (options?.currencySign === "accounting" ? "()" : ""),
		// Longer labels go first, so a short unit like `g` can't cut into `grame`.
		labels: Array.from(labels).sort((a, b) => b.length - a.length),
	};
}

// Read once per formatter: a platform that caches its formatters reads each format once.
const localeDetails = new WeakMap<NumberFormatter, NumberLocaleDetails>();

/** What `locales` and `options` render, and what a user may type into a field that shows them. */
export function getNumberLocaleDetails(
	locale: LocaleService,
	locales?: unknown,
	options?: NumberFormatOptionsWithRounding,
): NumberLocaleDetails {
	const formatter = locale.numberFormat(locales, options);
	let details = localeDetails.get(formatter);
	if (!details) {
		details = readLocaleDetails(locale, formatter, locales, options);
		localeDetails.set(formatter, details);
	}
	return details;
}

/** Every occurrence of `search` in `text` replaced: `replaceAll` is newer than core's engines. */
function replaceEvery(text: string, search: string, replacement: string): string {
	return text.split(search).join(replacement);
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
 * decimal separators of the locale's formats, currency, unit and word labels, percent and permille
 * signs, exponents, leading, trailing and accounting signs, and the digits of the locale, of its
 * numbering system and of the Arabic-Indic, Persian, fullwidth and Han systems. `null` when it
 * doesn't parse to a finite number, or when it holds dots that can't all be group separators.
 */
export function parseNumber(
	locale: LocaleService,
	formattedNumber: string,
	locales?: unknown,
	options?: NumberFormatOptionsWithRounding,
): number | null {
	let input = formattedNumber.replace(FORMAT_CONTROL_GLOBAL_RE, "").trim();

	// Without a locale, digits of another numeral system pick their locale.
	let computedLocale = locales;
	if (computedLocale === undefined) {
		if (ARABIC_PERSIAN_DETECT_RE.test(input)) {
			computedLocale = "ar";
		} else if (HAN_DETECT_RE.test(input)) {
			computedLocale = "zh";
		}
	}

	const details = getNumberLocaleDetails(locale, computedLocale, options);
	const { groups, decimals, decimal, group: displayGroup, labels, digits } = details;
	const exponentSeparator = details.symbols.exponentSeparator;

	input = input.replace(ANY_MINUS_RE, "-").replace(ANY_PLUS_RE, "+");

	// Whole labels go before the punctuation inside them is read. In pt-CV the narrow dollar sign
	// can also be the decimal separator (12$50 $): it stays between digits.
	const labeledInput = input;
	for (const label of labels) {
		if (label !== decimal) {
			input = replaceEvery(input, label, "");
		}
	}

	// Percent signs are read after the labels (celsius-per-percent holds one), as a prefix or suffix.
	const percent = PERCENT_RE.test(input);
	const permille = PERMILLE_RE.test(input);
	let displayPunctuation = input !== labeledInput || percent || permille;
	input = input.replace(/[%٪％﹪‰؉]/g, "");

	const toAsciiDigits = (text: string, readInput: boolean) =>
		text.replace(/[\p{Nd}零〇一二三四五六七八九]/gu, (char) => {
			const localeDigit = digits.indexOf(char);
			if (localeDigit !== -1) {
				// The locale's digits come first: one only the configured system has identifies it.
				if (readInput && localeDigit >= 10) {
					displayPunctuation = true;
				}
				return String(localeDigit % 10);
			}
			const hanDigit = HAN_NUMERALS.indexOf(char);
			if (hanDigit !== -1) {
				return String(Math.max(hanDigit - 1, 0));
			}
			// ASCII, Arabic-Indic, Persian and fullwidth digits each start on a multiple of 16.
			return isNumeralChar(char) ? String(char.charCodeAt(0) % 16) : char;
		});
	input = toAsciiDigits(input, true);

	// The exponent separator can hold digits (`×۱۰^` in fa-IR), typed in either numeral system.
	if (exponentSeparator) {
		input = replaceEvery(input, toAsciiDigits(exponentSeparator, false), "e");
	}

	// An opening parenthesis is enough while the user edits an accounting amount.
	if (options?.currencySign === "accounting") {
		input = input.replace(/^\s*\(/, "-");
	}

	// Signs are read after the labels. A trailing hyphen of a partial label (US-) or of an
	// unfinished exponent (1.3e-) belongs to the text.
	let isNegative = false;
	input = input.replace(/^\s*[+-]\s*|(?<![\p{L}\p{M}])[+-]\s*$/gu, (sign) => {
		isNegative ||= sign.includes("-");
		return "";
	});

	// A space-grouped paste can use a foreign decimal mark (French 1 234,56 in a US field): it
	// becomes the locale's before the locale's groups are removed.
	input = input
		.replace(/(\d\p{Zs}+\d+)[.,](?=\d+(?![\d.,]))/u, `$1${decimal}`)
		.replace(/(?<=\d)\p{Zs}+(?=\d)/gu, "");

	// The last decimal mark wins where clipboard and field punctuation differ. With a label kept,
	// the display's first group may be short after a deletion; an ungrouped display still reads a
	// complete group (12.345 € in de-DE).
	const labeledGroup =
		displayPunctuation &&
		(displayGroup && /^\s*\d+(\D+)/u.exec(input)?.[1] === displayGroup
			? displayGroup
			: /^\s*[1-9]\d{0,2}(\D+)\d{3}(?!\d)/u.exec(input)?.[1]);
	const textWithGroups = input;
	const lastDecimal = Math.max(...decimals.map((mark) => textWithGroups.lastIndexOf(mark)));

	for (const separator of groups) {
		const index = textWithGroups.indexOf(separator);
		const isDecimal =
			index >= 0 &&
			index === textWithGroups.lastIndexOf(separator) &&
			(index === lastDecimal ||
				(lastDecimal < 0 && separator === "." && separator !== displayGroup)) &&
			(separator === decimal || separator !== labeledGroup);
		if (isDecimal) {
			continue;
		}
		if (SPACE_SEPARATOR_RE.test(separator)) {
			input = input.replace(/\p{Zs}/gu, "");
		} else if (/['’]/.test(separator)) {
			input = input.replace(/['’]/g, "");
		} else {
			input = replaceEvery(input, separator, "");
		}
	}

	for (const mark of decimals) {
		input = replaceEvery(input, mark, ".");
	}

	const unformatted = input
		.replace(/[．٫]/g, ".")
		.replace(/[，٬]/g, "")
		// Dots an edited label leaves (21,5 st.) go once the symbols between them are removed.
		.replace(/\.(?!\d)/g, "")
		// The space a prefix label leaves (`R$ 13,00`) would split the sign from the digits.
		.trim();

	// Mixed-locale text (`1.234.567.89` pasted into an en-US field): the last dot is the decimal
	// separator and the others group, so they must sit where groups end.
	const dotParts = unformatted.split(".");
	if (dotParts.length > 2 && !isGroupedByDots(dotParts)) {
		return null;
	}

	// `parseFloat` would read a number before an infinity sign.
	if (input.indexOf("∞") !== -1) {
		return null;
	}

	const lastDot = unformatted.lastIndexOf(".");
	const digitsOnly =
		lastDot === -1
			? unformatted
			: `${unformatted.slice(0, lastDot).replace(/\./g, "")}${unformatted.slice(lastDot)}`;
	let num = parseFloat((isNegative ? "-" : "") + digitsOnly);

	if (permille) {
		num = shiftDecimal(num, -3);
	} else if (
		!(options?.style === "unit" && options.unit === "percent") &&
		(percent || options?.style === "percent")
	) {
		num = shiftDecimal(num, -2);
	}

	return Number.isFinite(num) ? num : null;
}
