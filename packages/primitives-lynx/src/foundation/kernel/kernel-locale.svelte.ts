// The locale of the page's numbers. An app sets it, as Lynx has no Intl and doesn't say the phone's.
import {
	cachedLocale,
	type CollatorOptions,
	type LocaleService,
	type NumberFormatOptions,
} from "@sohedra/primitives-core/foundation/kernel";

import { searchCollator } from "./kernel-collator.js";
import { englishNumberFormat } from "./kernel-english-number.js";
import type { LocaleSettings } from "./kernel-types.js";

function serviceOf({ locale, numberFormat = englishNumberFormat }: LocaleSettings): LocaleService {
	return cachedLocale({
		// Boundary: core forwards a component's `locale` and `format` props untouched.
		numberFormat: (locales, options) =>
			numberFormat((locales ?? locale) as string, options as Intl.NumberFormatOptions),
		collator: (_locales, options) => searchCollator(options),
	});
}

let service: LocaleService = $state.raw(serviceOf({}));

/**
 * Sets how components show numbers: in which language, and with whose formatter. Without one they are
 * plain English. Call it at the top of the app's entry, which both of Lynx's threads run, before
 * `mountPage`; what is shown follows a later call.
 *
 * ```ts
 * import { NumberFormat } from "@formatjs/intl-numberformat";
 * import "@formatjs/intl-numberformat/locale-data/de";
 * setLocale({ locale: "de", numberFormat: (locales, options) => new NumberFormat(locales, options) });
 * ```
 */
export function setLocale(settings: LocaleSettings): void {
	service = serviceOf(settings);
}

/** The Lynx platform's locale service: the one `setLocale` set last. */
export const lynxLocale: LocaleService = {
	numberFormat: (locales: unknown, options?: NumberFormatOptions) =>
		service.numberFormat(locales, options),
	collator: (locales: unknown, options?: CollatorOptions) => service.collator(locales, options),
};
