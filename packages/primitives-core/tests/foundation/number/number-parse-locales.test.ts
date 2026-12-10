// Parsing what a locale's formats render, and what users type into them: grouping turned off,
// spaces between digits, prefix symbols with a space, labels with periods, hyphens or plural forms,
// other numbering systems, accounting negatives, exponents and stray dots.
import { describe, expect, it } from "vitest";

import { parseNumber } from "../../../src/foundation/number/index.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

/** `parseNumber` on Node's `Intl`, with `Intl`'s own option type. */
const parse = (text: string, locale?: string, format?: Intl.NumberFormatOptions) =>
	parseNumber(intlLocale, text, locale, format);

describe("parseNumber", () => {
	describe("with grouping turned off", () => {
		it.each([
			{ name: "one alternate decimal", text: "1.5", value: 1.5 },
			{ name: "an ambiguous three-digit fraction", text: "1.234", value: 1.234 },
			{ name: "repeated groups", text: "1.234.567", value: 1234567 },
		])("reads $name in de-DE", ({ text, value }) => {
			expect(parse(text, "de-DE", { useGrouping: false })).toBe(value);
		});

		describe.each([
			{ name: "currency", label: "€", format: { style: "currency", currency: "EUR" } },
			{ name: "unit", label: "kg", format: { style: "unit", unit: "kilogram" } },
		] as const)("with a $name label in de-DE", ({ label, format }) => {
			it.each([
				{ name: "a short fraction", text: "1.5", expected: 1.5 },
				{ name: "a negative fraction", text: "-1.05", expected: -1.05 },
				{ name: "a fraction below one", text: "0.125", expected: 0.125 },
				{ name: "four fractional digits", text: "1.2345", expected: 1.2345 },
				{ name: "an ungrouped integer part", text: "1234.567", expected: 1234.567 },
				{ name: "a single thousands group", text: "12.345", expected: 12345 },
				{ name: "multiple thousands groups", text: "1.234.567", expected: 1234567 },
				{ name: "a group and native decimal", text: "12.345,67", expected: 12345.67 },
			])("reads $name", ({ text, expected }) => {
				expect(parse(`${text} ${label}`, "de-DE", { ...format, useGrouping: false })).toBe(
					expected,
				);
			});
		});
	});

	it("reads a typed percent sign as the only one left beside a long percent unit label", () => {
		expect(parse("12%", "en-US", { style: "unit", unit: "percent", unitDisplay: "long" })).toBe(12);
	});

	it("parses a localized exponent separator typed with ASCII digits", () => {
		// The fa-IR separator is `×۱۰^`, with Persian digits.
		expect(parse("1.235×10^3", "fa-IR", { notation: "scientific" })).toBe(1235);
	});

	it("reads a space between digits as grouping in a locale that doesn't group with spaces", () => {
		expect(parse("1 234,56", "de-DE")).toBe(1234.56);
		expect(parse("1 234,56", "de-DE")).toBe(1234.56);
		expect(parse("1 234,56", "de-DE")).toBe(1234.56);
		expect(parse("1 234.56", "en-US")).toBe(1234.56);
		expect(parse("-1 234,5", "de-DE")).toBe(-1234.5);
	});

	describe("prefix symbols followed by a space", () => {
		it.each([
			{ name: "pt-BR BRL", locale: "pt-BR", format: { style: "currency", currency: "BRL" } },
			{ name: "pt-BR USD", locale: "pt-BR", format: { style: "currency", currency: "USD" } },
			{ name: "pt-BR EUR", locale: "pt-BR", format: { style: "currency", currency: "EUR" } },
			{ name: "en-US CHF", locale: "en-US", format: { style: "currency", currency: "CHF" } },
			{ name: "eu-ES percent", locale: "eu-ES", format: { style: "percent" } },
		] as const)("reads back what the format renders ($name)", ({ locale, format }) => {
			const formatter = new Intl.NumberFormat(locale, format);
			const value = format.style === "percent" ? 0.14 : 13.5;

			expect(parse(formatter.format(value), locale, format)).toBe(value);
			expect(parse(formatter.format(-value), locale, format)).toBe(-value);
		});

		it("reads typed negatives", () => {
			const brl = { style: "currency", currency: "BRL" } as const;
			expect(parse("-R$ 14,00", "pt-BR", brl)).toBe(-14);
			expect(parse("-R$ 14,00", "pt-BR", brl)).toBe(-14);
			expect(parse("-R$ 1.234,567", "pt-BR", brl)).toBe(-1234.567);
			expect(parse("R$ 1.234,567", "pt-BR", brl)).toBe(1234.567);
			expect(parse("-US$ 13,00", "pt-BR", { style: "currency", currency: "USD" })).toBe(-13);
			expect(parse("-€ 13", "pt-BR", { style: "currency", currency: "EUR" })).toBe(-13);
			expect(parse("-CHF 13.50", "en-US", { style: "currency", currency: "CHF" })).toBe(-13.5);
			expect(parse("−% 14", "eu-ES", { style: "percent" })).toBe(-0.14);
			expect(parse("−% 14", "eu-ES", { style: "percent" })).toBe(-0.14);
		});
	});

	describe("unit labels", () => {
		it.each([
			{ name: "pl-PL celsius", locale: "pl-PL", unit: "celsius" },
			{ name: "pl-PL hour", locale: "pl-PL", unit: "hour" },
			{ name: "pl-PL week", locale: "pl-PL", unit: "week" },
			{ name: "fr-FR week", locale: "fr-FR", unit: "week" },
			{ name: "de-CH hour", locale: "de-CH", unit: "hour" },
			{ name: "da-DK month", locale: "da-DK", unit: "month" },
			{ name: "ru-RU yard", locale: "ru-RU", unit: "yard" },
			{ name: "ru-RU fluid-ounce", locale: "ru-RU", unit: "fluid-ounce" },
			{ name: "en-US kilometer-per-hour", locale: "en-US", unit: "kilometer-per-hour" },
			{ name: "en-US mile-per-hour", locale: "en-US", unit: "mile-per-hour" },
		])("reads back an abbreviated label ($name)", ({ locale, unit }) => {
			const format = { style: "unit", unit } as const;
			const formatter = new Intl.NumberFormat(locale, format);

			for (const value of [1, 2, 5, 21.5, -21.5, 1234.5]) {
				expect(parse(formatter.format(value), locale, format)).toBe(value);
			}
		});

		it("reads typed values with a period in the label", () => {
			const celsius = { style: "unit", unit: "celsius" } as const;
			expect(parse("21,7 st. C", "pl-PL", celsius)).toBe(21.7);
			expect(parse("-21,7 st. C", "pl-PL", celsius)).toBe(-21.7);
			expect(parse("21,7 st.", "pl-PL", celsius)).toBe(21.7);
			expect(parse("2,5 sem.", "fr-FR", { style: "unit", unit: "week" })).toBe(2.5);
		});

		// Irish writes `7 n-acra`, while the label for 1 is `acra`; other locale data uses `acres`.
		const acre = { style: "unit", unit: "acre", unitDisplay: "long" } as const;
		const gaAcre = new Intl.NumberFormat("ga", acre).format(7);

		it.skipIf(!gaAcre.includes("-"))("reads no minus sign from a hyphen inside a label", () => {
			expect(parse(gaAcre, "ga", acre)).toBe(7);
		});

		// Akan labels 1 as `grame 1` but other counts as `5 g`; other locale data uses `1 gram`.
		const gram = { style: "unit", unit: "gram", unitDisplay: "long" } as const;
		const akGram = new Intl.NumberFormat("ak", gram);

		it.skipIf(!akGram.format(1).startsWith("grame"))(
			"strips a label that contains a shorter label of the same format",
			() => {
				expect([0, 1, -1, 5].map((value) => parse(akGram.format(value), "ak", gram))).toEqual([
					0, 1, -1, 5,
				]);
			},
		);

		// Sinhala puts the currency name before the number, and the AMD name holds a zero-width
		// joiner; other locale data uses English names.
		const siAmd = { style: "currency", currency: "AMD", currencyDisplay: "name" } as const;
		const siFormatted = new Intl.NumberFormat("si", siAmd).format(12.5);

		it.skipIf(!/\p{Cf}/u.test(siFormatted))(
			"strips a label that contains a format control character",
			() => {
				expect(parse(siFormatted, "si", siAmd)).toBe(12.5);
			},
		);

		it("doesn't rescale a unit whose label contains a percent sign", () => {
			const format = { style: "unit", unit: "celsius-per-percent" } as const;
			const formatted = new Intl.NumberFormat("pl-PL", format).format(0.01);
			expect(formatted).toContain("%");

			expect(parse(formatted, "pl-PL", format)).toBe(0.01);
			// Long percent labels change with the plural form (`٢٪` but words for 1 in ar-EG).
			const percent = { style: "unit", unit: "percent", unitDisplay: "long" } as const;
			expect(parse(new Intl.NumberFormat("ar-EG", percent).format(2), "ar-EG", percent)).toBe(2);
			// A typed percent sign still scales other units.
			expect(parse("12%", "en-US", { style: "unit", unit: "kilogram" })).toBe(0.12);
		});

		it("scales percent style even when a unit option is also set", () => {
			// Intl ignores `unit` outside unit style.
			expect(parse("13%", "en-US", { style: "percent", unit: "percent" })).toBe(0.13);
		});
	});

	describe("numbering systems", () => {
		// The numbering system is pinned because engines disagree on some locales' defaults.
		it.each([
			{ name: "bn-BD", locale: "bn-BD-u-nu-beng" },
			{ name: "as-IN", locale: "as-IN-u-nu-beng" },
			{ name: "mr-IN", locale: "mr-IN-u-nu-deva" },
			{ name: "ne-NP", locale: "ne-NP-u-nu-deva" },
			{ name: "my-MM", locale: "my-MM-u-nu-mymr" },
			{ name: "dz-BT", locale: "dz-BT-u-nu-tibt" },
			{ name: "en-US with Thai digits", locale: "en-US-u-nu-thai" },
		])("reads the digits of the locale's numbering system ($name)", ({ locale }) => {
			const percent = { style: "percent", maximumFractionDigits: 1 } as const;
			const currency = { style: "currency", currency: "USD" } as const;

			for (const value of [1234.5, -1234.5, 0.07]) {
				expect(parse(new Intl.NumberFormat(locale).format(value), locale)).toBe(value);
				expect(parse(new Intl.NumberFormat(locale, currency).format(value), locale, currency)).toBe(
					value,
				);
			}
			expect(parse(new Intl.NumberFormat(locale, percent).format(0.125), locale, percent)).toBe(
				0.125,
			);
		});

		it("reads ASCII digits in a locale with non-Latin digits", () => {
			expect(parse("1234.5", "bn-BD-u-nu-beng")).toBe(1234.5);
			expect(parse("-12", "mr-IN-u-nu-deva")).toBe(-12);
		});

		it("reads the digits of the numberingSystem option", () => {
			const format: Intl.NumberFormatOptions = { numberingSystem: "deva" };
			const formatted = new Intl.NumberFormat("en-US", format).format(1234.5);

			expect(parse(formatted, "en-US", format)).toBe(1234.5);
		});

		it("reads the decimal separator of the numberingSystem option", () => {
			// ur uses `.` with Latin digits but `،` with Arabic ones.
			const format: Intl.NumberFormatOptions = { numberingSystem: "arab" };
			const formatted = new Intl.NumberFormat("ur", format).format(1.5);

			expect(parse(formatted, "ur", format)).toBe(1.5);
			// The locale's usual separator still reads as the decimal.
			expect(parse("21,7", "de-DE", format)).toBe(21.7);
		});
	});

	describe("accounting negatives", () => {
		it.each([
			{ name: "en-US USD", locale: "en-US", currency: "USD" },
			{ name: "fr-FR EUR", locale: "fr-FR", currency: "EUR" },
			{ name: "ja-JP JPY", locale: "ja-JP", currency: "JPY" },
			{ name: "ar USD", locale: "ar", currency: "USD" },
			{ name: "de-DE EUR (minus sign)", locale: "de-DE", currency: "EUR" },
		])("reads back what the format renders ($name)", ({ locale, currency }) => {
			const format = { style: "currency", currency, currencySign: "accounting" } as const;
			const formatter = new Intl.NumberFormat(locale, format);

			expect(parse(formatter.format(-13), locale, format)).toBe(-13);
			expect(parse(formatter.format(13), locale, format)).toBe(13);
		});

		const accounting = { style: "currency", currency: "USD", currencySign: "accounting" } as const;

		it("reads typed accounting negatives", () => {
			expect(parse("($14.00)", "en-US", accounting)).toBe(-14);
			expect(parse("(14)", "en-US", accounting)).toBe(-14);
			// A sign typed after the closing parenthesis keeps the value negative.
			expect(parse("($14.00)-", "en-US", accounting)).toBe(-14);
		});

		it("reads one without its closing parenthesis as negative", () => {
			expect(parse("($14.00", "en-US", accounting)).toBe(-14);
			expect(parse("(14", "en-US", accounting)).toBe(-14);
			expect(parse("(", "en-US", accounting)).toBe(null);
		});

		it("reads no negative from parentheses without the accounting format", () => {
			expect(parse("($14.00)", "en-US", { style: "currency", currency: "USD" })).toBe(null);
		});
	});

	describe("separators", () => {
		it("reads the group separator of locales that only group from six digits", () => {
			// ee formats `11111.1` without a separator but `1,234,567.89` with one.
			const currency = { style: "currency", currency: "USD" } as const;

			expect(parse(new Intl.NumberFormat("ee").format(1234567.89), "ee")).toBe(1234567.89);
			expect(parse(new Intl.NumberFormat("ee", currency).format(1234567.89), "ee", currency)).toBe(
				1234567.89,
			);
		});

		it.each([
			{ name: "de-DE", locale: "de-DE" },
			{ name: "de-CH", locale: "de-CH" },
		])("reads the groups of compact values below the abbreviation ($name)", ({ locale }) => {
			// `10.001` is grouped while `1,1 Mio.` is abbreviated.
			const format = { notation: "compact" } as const;
			const formatted = new Intl.NumberFormat(locale, format).format(10001);

			expect(parse(formatted, locale, format)).toBe(10001);
		});

		it("keeps a dot typed before a separator or percent sign as the decimal", () => {
			expect(parse("0.,25", "en-US")).toBe(0.25);
			expect(parse("$5.,00", "en-US", { style: "currency", currency: "USD" })).toBe(5);
			expect(parse("0.'25", "de-CH")).toBe(0.25);
			expect(parse("0.，25", "en-US")).toBe(0.25);
			expect(parse("0.٬25", "en-US")).toBe(0.25);
			expect(parse("0.%25", "en-US", { style: "percent" })).toBe(0.0025);
		});

		it("reads no number from many dots that can't all be group separators", () => {
			// Large on purpose: the parse stays linear in the text's length.
			expect(parse(`${".0".repeat(40000)}.5`, "en-US")).toBe(null);
		});
	});

	describe("signs", () => {
		it("reads a trailing minus after a complete label or Han numerals", () => {
			expect(parse("12 kg-", "en-US", { style: "unit", unit: "kilogram" })).toBe(-12);
			const code = { style: "currency", currency: "USD", currencyDisplay: "code" } as const;
			expect(parse("12,00 USD-", "de-DE", code)).toBe(-12);
			expect(parse("一二-", "zh")).toBe(-12);
		});

		it("reads no minus sign from the hyphen of an unfinished exponent", () => {
			expect(parse("1.3E-", "en-US", { notation: "scientific" })).toBe(1.3);
		});

		it("reads no minus sign from a hyphen left by a partly deleted label", () => {
			const format = { style: "currency", currency: "USD", currencyDisplay: "name" } as const;

			// Backspacing `12,00 US-Dollar`.
			expect(parse("12,00 US-", "de-DE", format)).toBe(12);
			expect(parse("12,00-", "de-DE", format)).toBe(-12);
		});
	});
});
