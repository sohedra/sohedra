import { localeTextFilter, type TextFilter } from "@sohedra/primitives-core/foundation/filter";

import { webPlatform } from "../kernel/index.js";
import type { TextFilterOptions } from "./filter-types.js";

/**
 * Returns text filters that match items against a query the way people search: by default they
 * ignore case, accents and punctuation. Select's and Autocomplete's `useFilter`.
 */
export function useTextFilter(options: TextFilterOptions = {}): TextFilter {
	const { locale, ...collatorOptions } = options;
	return localeTextFilter(webPlatform.locale, locale, collatorOptions);
}
