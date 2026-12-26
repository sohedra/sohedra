// Lynx's own number formatter gives what Intl gives in English, whole and in parts, for plain and
// percent numbers, and says once what it can't do.
import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { parseNumber } from "@sohedra/primitives-core/foundation/number";
import { afterEach, describe, expect, it, vi } from "vitest";

import { englishNumberFormat } from "../../../src/foundation/kernel/kernel-english-number.js";

const VALUES = [
	0,
	-0,
	1,
	-1,
	0.4,
	0.125,
	0.145,
	0.285,
	0.0004,
	1.005,
	12.3456,
	99.995,
	999,
	1000,
	12345.678,
	-1234567.891,
	0.565,
	0.07,
	1e-7,
	123456789012,
	NaN,
	Infinity,
	-Infinity,
];
const OPTIONS: Intl.NumberFormatOptions[] = [
	{},
	{ style: "percent" },
	{ style: "percent", minimumFractionDigits: 1 },
	{ minimumFractionDigits: 2 },
	{ maximumFractionDigits: 0 },
	{ minimumFractionDigits: 1, maximumFractionDigits: 2, useGrouping: false },
];

describe("englishNumberFormat", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		resetLogs();
	});

	it.each(OPTIONS)("formats as Intl does with %o", (options) => {
		const intl = new Intl.NumberFormat("en-US", options);
		const own = englishNumberFormat("en-US", options as object);
		for (const value of VALUES) {
			expect([value, own.format(value)]).toEqual([value, intl.format(value)]);
			expect(own.formatToParts(value)).toEqual(intl.formatToParts(value));
		}
	});

	it("gives parts a typed number is read back with", () => {
		const locale = { numberFormat: englishNumberFormat, collator: () => ({ compare: () => 0 }) };
		expect(parseNumber(locale, "-1,234.5", "en")).toBe(-1234.5);
	});

	it.each<[string, string | undefined, Intl.NumberFormatOptions]>([
		["another language", "de", {}],
		["a currency", "en", { style: "currency", currency: "EUR" }],
		["compact numbers", undefined, { notation: "compact" }],
		["an option it doesn't read", "en", { signDisplay: "always" }],
		["a grouping it doesn't know", "en", { useGrouping: "min2" }],
	])("warns once of %s, and formats plainly", (_what, locales, options) => {
		const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
		expect(englishNumberFormat(locales, options).format(1234.5)).toBe("1,234.5");
		englishNumberFormat(locales, options);
		expect(warned).toHaveBeenCalledOnce();
		expect(warned.mock.calls[0]![0]).toContain("setLocale");
	});
});
