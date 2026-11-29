// A locale service on Node's `Intl`, as the web platform's (without its cache), for decisions that
// format and parse numbers.
import type {
	CollatorOptions,
	LocaleService,
	NumberFormatOptions,
} from "../../src/foundation/kernel/index.js";

/** A locale service on the host's `Intl`. */
export const intlLocale: LocaleService = {
	numberFormat: (locales: unknown, options?: NumberFormatOptions) =>
		// Boundary: core's option types are structural subsets of `Intl`'s; the values pass through.
		new Intl.NumberFormat(locales as Intl.LocalesArgument, options as Intl.NumberFormatOptions),
	collator: (locales: unknown, options?: CollatorOptions) =>
		// Boundary: as above, for `Intl.CollatorOptions`.
		new Intl.Collator(locales as Intl.LocalesArgument, options as Intl.CollatorOptions),
};
