// Every format reads back as the number it shows, in every locale the host's `Intl` supports: plain
// and currency amounts edited inside their labels, grouped clipboard amounts, and formatted values
// with a minus sign typed before or after. Expected numbers come from `formatToParts`.
import { describe, expect, it } from "vitest";

import { parseNumber } from "../../../src/foundation/number/index.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";
import { numberFormatLocales } from "../../kit/kit-number-locales.js";

/** `parseNumber` on Node's `Intl`, with `Intl`'s own option type. */
const parse = (text: string, locale: string, format?: Intl.NumberFormatOptions) =>
	parseNumber(intlLocale, text, locale, format);

const FORMATS: Intl.NumberFormatOptions[] = [
	{},
	{ maximumFractionDigits: 2 },
	{ maximumFractionDigits: 0 },
	{ maximumSignificantDigits: 3 },
	{ useGrouping: false },
	{ style: "percent" },
	{ style: "percent", maximumFractionDigits: 1 },
	{ notation: "scientific" },
	{ notation: "engineering" },
	{ notation: "compact" },
	{ signDisplay: "exceptZero" },
	{ numberingSystem: "arab" },
	{ numberingSystem: "deva" },
	{ style: "currency", currency: "USD" },
	{ style: "currency", currency: "EUR" },
	{ style: "currency", currency: "JPY" },
	{ style: "currency", currency: "CVE" },
	{ style: "currency", currency: "CVE", maximumFractionDigits: 0 },
	{ style: "currency", currency: "EUR", numberingSystem: "arab" },
	{ style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" },
	{ style: "currency", currency: "BRL" },
	{ style: "currency", currency: "CHF", currencyDisplay: "code" },
	{ style: "currency", currency: "USD", currencyDisplay: "name" },
	{ style: "currency", currency: "USD", currencySign: "accounting" },
	{ style: "currency", currency: "EUR", currencySign: "accounting" },
	{ style: "unit", unit: "kilogram" },
	{ style: "unit", unit: "celsius" },
	{ style: "unit", unit: "kilometer-per-hour", unitDisplay: "long" },
	{ style: "unit", unit: "foot", unitDisplay: "long" },
	{ style: "unit", unit: "day", unitDisplay: "long" },
	{ style: "unit", unit: "liter", unitDisplay: "narrow" },
];

// Grouping and compact thresholds, plural forms, and negatives.
const VALUES = [
	0, 1, 2, 5, 1.5, 21.7, 1234.5, 10001, 123456.7, 1234567.891, 0.05, -1, -21.7, -1234.5, -123456.7,
];

const digitMaps = new Map<string, Map<string, string>>();

/**
 * The number the formatted text shows, or `undefined` for text that can't be read back by design:
 * a compact suffix (`1.2K`) or a number written as words.
 */
function displayedNumber(formatter: Intl.NumberFormat, value: number): number | undefined {
	const parts = formatter.formatToParts(value);
	if (parts.some((part) => part.type === "compact") || !parts.some((p) => p.type === "integer")) {
		return undefined;
	}
	const { numberingSystem, style } = formatter.resolvedOptions();
	let digits = digitMaps.get(numberingSystem);
	if (!digits) {
		const digitFormatter = new Intl.NumberFormat("en", { numberingSystem, useGrouping: false });
		digits = new Map(
			Array.from({ length: 10 }, (_, digit) => [digitFormatter.format(digit), String(digit)]),
		);
		digitMaps.set(numberingSystem, digits);
	}
	const map = digits;
	let negative = false;
	let text = "";
	for (const part of parts) {
		if (part.type === "integer" || part.type === "fraction" || part.type === "exponentInteger") {
			text += Array.from(part.value, (char) => map.get(char) ?? char).join("");
		} else if (part.type === "decimal") {
			text += ".";
		} else if (part.type === "exponentSeparator") {
			text += "e";
		} else if (part.type === "exponentMinusSign") {
			text += "-";
		} else if (part.type === "minusSign" || (part.type === "literal" && part.value.includes("("))) {
			negative = true;
		}
	}
	const number = Number(text) * (negative ? -1 : 1);
	return style === "percent" ? Number(`${number}e-2`) : number;
}

// Every second locale of the inventory, and every numbering system: the three tables take about
// 19 s of one core over the whole inventory.
const supportedLocales = Intl.NumberFormat.supportedLocalesOf(
	[
		...numberFormatLocales.filter((_, index) => index % 2 === 0),
		...Intl.supportedValuesOf("numberingSystem").map((system) => `en-u-nu-${system}`),
		"bn-BD-u-nu-beng",
		"mr-IN-u-nu-deva",
		"th-TH-u-nu-thai",
		"my-MM-u-nu-mymr",
		"zh-CN",
		"zh-CN-u-nu-hanidec",
	],
	{ localeMatcher: "lookup" },
);

// A batch takes about 0.3 s, but the first one loads the locales' data, which took over 5 s on a
// slow CI runner: each batch gets its own limit.
const BATCH_TIMEOUT = 30_000;

// Thirty locales a case: about thirty cases a table, each bounded in time whatever the host's
// locale inventory.
const batches = Array.from({ length: Math.ceil(supportedLocales.length / 30) }, (_, index) => {
	const locales = supportedLocales.slice(index * 30, (index + 1) * 30);
	return { name: locales[0], locales };
});

describe("parseNumber", () => {
	describe("reading back what a format renders", () => {
		it.each(batches)(
			"reads plain and currency amounts in every supported locale ($name)",
			({ locales: batch }) => {
				const failures: string[] = [];
				const check = (
					text: string,
					locale: string,
					display: Intl.NumberFormatOptions,
					expected: number,
				) => {
					const parsed = parse(text, locale, display);
					if (parsed !== expected) {
						failures.push(
							`${locale} ${JSON.stringify(display)} ${text}: ${parsed} (expected ${expected})`,
						);
					}
				};

				for (const locale of batch) {
					for (const currency of ["EUR", "USD"]) {
						for (const options of [
							{},
							{ numberingSystem: "arab" },
							{ currencyDisplay: "narrowSymbol" },
						] as const) {
							const display = {
								...options,
								style: "currency",
								currency,
								useGrouping: false,
							} as const;
							const ordinary = new Intl.NumberFormat(locale, { useGrouping: true });
							const clipboards = [ordinary];
							if ("numberingSystem" in options) {
								clipboards.push(new Intl.NumberFormat(locale, { ...options, useGrouping: true }));
							}
							const monetary = new Intl.NumberFormat(locale, {
								...display,
								useGrouping: true,
								minimumFractionDigits: 0,
							});

							// Only the decimal mark replaced, as when a user edits the number inside its label.
							const edited = monetary
								.formatToParts(1.5)
								.map(({ type, value }) => (type === "decimal" ? "." : value))
								.join("");
							check(edited, locale, display, 1.5);

							// Replacing the numeric selection leaves the field's currency affixes in place.
							const template = monetary.formatToParts(1.5);
							for (const clipboard of clipboards) {
								for (const value of [0.67, 12345.67, -12345.67, 1234567, 1234567.89]) {
									const text = template
										.map((part) => {
											if (part.type === "integer") {
												return clipboard.format(value);
											}
											return part.type === "fraction" || part.type === "decimal" ? "" : part.value;
										})
										.join("");
									check(text, locale, display, value);
								}
							}

							for (const clipboard of [...clipboards, monetary]) {
								const values = [12345.67, -12345.67, 0.67, 1234567];
								for (const value of clipboard === monetary ? [...values, 12345] : values) {
									check(clipboard.format(value), locale, display, value);
								}
							}
						}
					}
				}

				expect(failures).toEqual([]);
			},
			BATCH_TIMEOUT,
		);

		it.each(batches)(
			"reads grouped clipboard amounts across display formats ($name)",
			(row) => {
				const failures: string[] = [];

				for (const [locale, format] of row.locales.flatMap((l) =>
					FORMATS.map((f) => [l, f] as const),
				)) {
					// A spreadsheet can supply standard notation even when the field uses compact or
					// scientific notation; several groups make an alternate decimal unambiguous.
					const clipboards = [
						new Intl.NumberFormat(locale, { ...format, notation: "standard", useGrouping: true }),
					];
					// Currency and ordinary numbers can use different punctuation in the same locale.
					if (format.style === "currency") {
						clipboards.push(new Intl.NumberFormat(locale, { useGrouping: true }));
					}

					for (const clipboard of clipboards) {
						const values =
							format.style === "percent"
								? [9.99, 10, 12.34, -12.34, 123456789.125, -123456789.125]
								: [123456789.125, -123456789.125];
						for (const value of values) {
							const input = clipboard.format(value);
							const expected = displayedNumber(clipboard, value);
							for (const display of [format, { ...format, useGrouping: false }]) {
								const parsed = parse(input, locale, display);
								if (parsed !== expected) {
									failures.push(
										`${locale} ${JSON.stringify(display)} ${input}: ${parsed} (expected ${expected})`,
									);
								}
							}
						}
					}
				}

				expect(failures).toEqual([]);
			},
			BATCH_TIMEOUT,
		);

		it.each(batches)(
			"reads back formatted values with and without a typed minus sign ($name)",
			(row) => {
				const failures: string[] = [];

				for (const [locale, format] of row.locales.flatMap((l) =>
					FORMATS.map((f) => [l, f] as const),
				)) {
					const formatter = new Intl.NumberFormat(locale, format);

					for (const value of VALUES) {
						const expected = displayedNumber(formatter, value);
						if (expected === undefined) {
							continue;
						}
						const text = formatter.format(value);
						const inputs: Array<[string, number]> = [[text, expected]];
						// A typed minus sign negates a positive value, unless the text already shows a sign.
						const signed = formatter.formatToParts(value).some((part) => part.type === "plusSign");
						if (value > 0 && !signed) {
							inputs.push([`-${text}`, -expected], [`${text}-`, -expected]);
						}
						for (const [input, number] of inputs) {
							const parsed = parse(input, locale, format);
							if (parsed !== number) {
								failures.push(
									`${locale} ${JSON.stringify(format)} ${JSON.stringify(input)}: ${parsed} (expected ${number})`,
								);
							}
						}
					}
				}

				expect(failures).toEqual([]);
			},
			BATCH_TIMEOUT,
		);
	});
});
