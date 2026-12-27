import { usePlatform } from "../kernel/index.js";
import type { FilterItem, FilterItemOptions, FilterItemsView } from "./filter-types.js";

/**
 * An item of a list that filters (Select.Item, Menu's items): whether the query keeps it, by its name, which
 * is kept while the item is filtered out. Without a filter every item is kept. Call it while the part starts.
 */
export function useFilterItem(
	matches: FilterItemsView | undefined,
	options: FilterItemOptions,
): FilterItem {
	if (!matches) return { isMatched: true };
	const { scheduler } = usePlatform();
	let hasText = $state(false);
	// An item stays until its text is known: it has none before its box, whose first frame gives it.
	$effect(() => {
		const text = options.text();
		if (text) hasText = true;
		else if (text === "") return scheduler.frame(() => (hasText = true));
	});
	// Keeps the item in the filter's matches from then on, as long as it is mounted.
	$effect(() => {
		if (hasText) return matches.join(options);
	});
	return {
		get isMatched() {
			return matches.isVisible(options);
		},
	};
}
