import type { LocaleService } from "./kernel-types.js";

/**
 * `service` with one formatter or collator kept for each locale and options, as building one is
 * slow and core keeps what it learns of a formatter with it.
 */
export function cachedLocale(service: LocaleService): LocaleService {
	const formatters = new Map<string, ReturnType<LocaleService["numberFormat"]>>();
	const collators = new Map<string, ReturnType<LocaleService["collator"]>>();
	return {
		numberFormat: (locales, options) =>
			kept(formatters, locales, options, () => service.numberFormat(locales, options)),
		collator: (locales, options) =>
			kept(collators, locales, options, () => service.collator(locales, options)),
	};
}

function kept<Kept>(
	cache: Map<string, Kept>,
	locales: unknown,
	options: object | undefined,
	make: () => Kept,
): Kept {
	// An `Intl.Locale` and a list of locales are their tags as text.
	const key = JSON.stringify([String(locales), options]);
	const known = cache.get(key);
	if (known !== undefined) return known;
	const made = make();
	cache.set(key, made);
	return made;
}
