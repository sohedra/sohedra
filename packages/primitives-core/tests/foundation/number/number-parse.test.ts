// Parsing typed or formatted text into a number: text whose dots can't be group separators.
import { describe, expect, it } from "vitest";

import { parseNumber } from "../../../src/foundation/number/index.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

describe("parseNumber", () => {
	describe("text with more than one dot", () => {
		it("reads dots in group positions as group separators", () => {
			expect(parseNumber(intlLocale, "1.234.567.89")).toBe(1234567.89);
			expect(parseNumber(intlLocale, "123..456..789.01")).toBe(123456789.01);
		});

		it("reads nothing from dots no grouping puts there", () => {
			expect(parseNumber(intlLocale, "1.2.3")).toBe(null);
			expect(parseNumber(intlLocale, "12.34.567")).toBe(null);
			expect(parseNumber(intlLocale, "1234.567.89")).toBe(null);
			expect(parseNumber(intlLocale, ".5.5")).toBe(null);
		});
	});
});
