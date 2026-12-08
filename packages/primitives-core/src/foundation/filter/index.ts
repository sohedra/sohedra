// Filter: a filterable list: its query and its life across a close, the matching with the locale's collator, the visible items and groups, empty, and what each key does in its input.
export {
	FilterInputModality,
	type FilterInputModalityProps,
} from "./filter-input-modality.svelte.js";
export {
	type FilterKeyAction,
	type FilterKeyFacts,
	filterKeyAction,
	isTypingKey,
} from "./filter-key-rules.js";
export {
	type FilterItemFacts,
	type FilterMatch,
	FilterMatches,
	type FilterMatchesDeps,
	type FilterMatchesListPort,
	type FilterMatchesProps,
} from "./filter-matches.svelte.js";
export {
	FilterQuery,
	type FilterQueryChangeDetails,
	type FilterQueryChangeReason,
	type FilterQueryDeps,
	type FilterQueryPopupPort,
	type FilterQueryProps,
} from "./filter-query.svelte.js";
export {
	createTextFilter,
	localeTextFilter,
	type TextFilter,
	type TextMatch,
} from "./filter-text.js";
