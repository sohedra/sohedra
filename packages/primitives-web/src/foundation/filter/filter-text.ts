import { localeTextFilter, type TextFilter } from "@sohedra/primitives-core/foundation/filter";

import { webPlatform } from "../kernel/index.js";

/** The options of a text filter: the collator's, and its locale. */
export interface TextFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Defaults to the user's runtime locale. */
	locale?: Intl.LocalesArgument | undefined;
}

/**
 * Returns text filters that match items against a query the way people search: by default they
 * ignore case, accents and punctuation. Select's and Autocomplete's `useFilter`.
 */
export function useTextFilter(options: TextFilterOptions = {}): TextFilter {
	const { locale, ...collatorOptions } = options;
	return localeTextFilter(webPlatform.locale, locale, collatorOptions);
}
