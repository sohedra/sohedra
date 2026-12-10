import type { Collator, CollatorOptions, LocaleService } from "../kernel/index.js";
import { stringifyAsLabel } from "../list/index.js";

/** Matches an item against a query; `itemToString` turns an item into its text. */
export type TextMatch = <Item>(
	item: Item,
	query: string,
	itemToString?: (item: Item) => string,
) => boolean;

/** The three ways a text filter matches an item: the query anywhere, at the start, or at the end. */
export interface TextFilter {
	/** Whether the item's text holds the query anywhere. */
	readonly contains: TextMatch;
	/** Whether the item's text starts with the query. */
	readonly startsWith: TextMatch;
	/** Whether the item's text ends with the query. */
	readonly endsWith: TextMatch;
}

// An item's text: `itemToString`'s, else the item as the trigger shows it.
function textOf<Item>(item: Item, itemToString: ((item: Item) => string) | undefined): string {
	return itemToString && item != null ? itemToString(item) : stringifyAsLabel(item);
}

/** The comparison a filter makes by default: case, accents and punctuation don't count. */
const FILTER_COLLATOR_OPTIONS: CollatorOptions = Object.freeze({
	usage: "search",
	sensitivity: "base",
	ignorePunctuation: true,
});

/**
 * A text filter that compares with `collator`. An item reads as `itemToString`'s text, else its
 * `label` (as the trigger shows it); an empty query matches every item.
 */
export function createTextFilter(collator: Collator): TextFilter {
	const same = (a: string, b: string) => collator.compare(a, b) === 0;
	return {
		contains(item, query, itemToString) {
			if (!query) {
				return true;
			}
			const text = textOf(item, itemToString);
			for (let index = 0; index <= text.length - query.length; index += 1) {
				if (same(text.slice(index, index + query.length), query)) {
					return true;
				}
			}
			return false;
		},
		startsWith(item, query, itemToString) {
			if (!query) {
				return true;
			}
			const text = textOf(item, itemToString);
			return same(text.slice(0, query.length), query);
		},
		endsWith(item, query, itemToString) {
			if (!query) {
				return true;
			}
			const text = textOf(item, itemToString);
			return text.length >= query.length && same(text.slice(text.length - query.length), query);
		},
	};
}

/**
 * The default text filter for `locales`, on the platform's collator; `options` go over the
 * default comparison.
 */
export function localeTextFilter(
	locale: LocaleService,
	locales: unknown,
	options?: CollatorOptions,
): TextFilter {
	return createTextFilter(locale.collator(locales, { ...FILTER_COLLATOR_OPTIONS, ...options }));
}
