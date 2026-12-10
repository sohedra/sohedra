// A locale service on Node's `Intl`, as the web platform's (one formatter per locale and options),
// for decisions that format and parse numbers.
import type {
	CollatorOptions,
	LocaleService,
	NumberFormatOptions,
} from "../../src/foundation/kernel/index.js";

const formatters = new Map<string, Intl.NumberFormat>();

/** A locale service on the host's `Intl`. */
export const intlLocale: LocaleService = {
	numberFormat: (locales: unknown, options?: NumberFormatOptions) => {
		const key = JSON.stringify([locales, options]);
		let formatter = formatters.get(key);
		if (!formatter) {
			// Boundary: core's option types are structural subsets of `Intl`'s; the values pass through.
			formatter = new Intl.NumberFormat(
				locales as Intl.LocalesArgument,
				options as Intl.NumberFormatOptions,
			);
			formatters.set(key, formatter);
		}
		return formatter;
	},
	collator: (locales: unknown, options?: CollatorOptions) =>
		// Boundary: as above, for `Intl.CollatorOptions`.
		new Intl.Collator(locales as Intl.LocalesArgument, options as Intl.CollatorOptions),
};
