// cachedLocale keeps one formatter and one collator for each locale and options.
import { describe, expect, it, vi } from "vitest";

import { cachedLocale } from "../../../src/foundation/kernel/index.js";

describe("cachedLocale", () => {
	it("makes a formatter and a collator once for each locale and options", () => {
		const numberFormat = vi.fn(() => ({ format: String, formatToParts: () => [] }));
		const collator = vi.fn(() => ({ compare: () => 0 }));
		const locale = cachedLocale({ numberFormat, collator });
		const percent = locale.numberFormat("en", { style: "percent" });
		expect(locale.numberFormat("en", { style: "percent" })).toBe(percent);
		expect(locale.numberFormat("de", { style: "percent" })).not.toBe(percent);
		expect(locale.numberFormat("en")).not.toBe(percent);
		expect(numberFormat).toHaveBeenCalledTimes(3);
		expect(locale.collator(["en", "de"])).toBe(locale.collator(["en", "de"]));
		expect(collator).toHaveBeenCalledOnce();
	});

	it("tells one Intl.Locale from another", () => {
		const locale = cachedLocale({
			numberFormat: (locales) => new Intl.NumberFormat(locales as Intl.Locale),
			collator: () => ({ compare: () => 0 }),
		});
		expect(locale.numberFormat(new Intl.Locale("en")).format(1.5)).toBe("1.5");
		expect(locale.numberFormat(new Intl.Locale("de")).format(1.5)).toBe("1,5");
	});
});
