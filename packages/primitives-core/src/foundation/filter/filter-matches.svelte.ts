import { untrack } from "svelte";
import { SvelteSet } from "svelte/reactivity";

import { type LocaleService, watch } from "../kernel/index.js";
import { localeTextFilter } from "./filter-text.js";
import type {
	FilterMatch,
	FilterItemFacts,
	FilterMatchesProps,
	FilterMatchesListView,
	FilterMatchesDeps,
	FilterResult,
} from "./filter-types.js";

/**
 * Which items of a filterable list the query keeps. Items join whether or not they render, so a
 * hidden item keeps the text it last rendered. An item renders until its text was matched once,
 * and the highlight moves with the results: a positional highlight never lands on another item.
 */
export class FilterMatches {
	// 1. Inputs
	readonly #props: () => FilterMatchesProps;
	readonly #list: FilterMatchesListView;
	readonly #locale: LocaleService;

	// 2. Owned objects
	readonly #items = new SvelteSet<FilterItemFacts>();
	// Counts joins and leaves, so the matching follows an item that leaves as another joins.
	#joins = $state(0);
	#result: FilterResult | null = $state.raw(null);
	// Bookkeeping nothing renders: each item's last known text, the query of the last matching,
	// and the rendered items the list had.
	readonly #texts = new Map<FilterItemFacts, string>();
	#lastQuery: string | null = null;
	#lastElements: readonly unknown[] | null = null;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The trimmed query. */
	readonly query: string = $derived.by(() => this.#props().query.trim());
	readonly #defaultMatch: FilterMatch = $derived.by(
		() => localeTextFilter(this.#locale, this.#props().locale).contains,
	);
	/** The match in use: none without a query or when the app filters the items itself. */
	readonly #match: FilterMatch | null = $derived.by(() => {
		const filter = this.#props().filter;
		return this.query === "" || filter === null ? null : (filter ?? this.#defaultMatch);
	});
	/** Whether filtering highlights the first match now. */
	readonly autoHighlightEnabled: boolean = $derived.by(() => {
		const { open, autoHighlight } = this.#props();
		return open && (autoHighlight === "always" || (autoHighlight && this.query !== ""));
	});
	/** Whether no item matches (or none joined, without a query). */
	readonly empty: boolean = $derived.by(() =>
		this.#result === null ? this.#items.size === 0 : this.#result.visible.size === 0,
	);

	/** Pure: reads nothing until connected. */
	constructor(props: () => FilterMatchesProps, deps: FilterMatchesDeps) {
		this.#props = props;
		this.#list = deps.list;
		this.#locale = deps.locale;
	}

	/** Whether `item` renders: it matches, or its text wasn't matched yet. */
	isVisible(item: FilterItemFacts): boolean {
		const result = this.#result;
		return result === null || !result.evaluated.has(item) || result.visible.has(item);
	}

	/** Whether the query left none of `group`'s items. */
	isGroupHidden(group: object): boolean {
		const result = this.#result;
		if (result === null) {
			return false;
		}
		let members = 0;
		for (const item of this.#items) {
			if (item.group === group) {
				if (this.isVisible(item) || item.retained?.()) {
					return false;
				}
				members += 1;
			}
		}
		return members > 0;
	}

	// The text `item` renders now, else the text it rendered last.
	#textOf(item: FilterItemFacts): string | undefined {
		const text = item.text();
		if (text !== undefined) {
			this.#texts.set(item, text);
			return text;
		}
		return this.#texts.get(item);
	}

	// The items' reactive texts as one key: an explicit label is read reactively, rendered text
	// isn't. `\u0000` separates them, as no label holds it.
	#labels(): string {
		let key = "";
		for (const item of this.#items) {
			key += `${item.text() ?? ""}\u0000`;
		}
		return key;
	}

	// The query or the items changed: the matches are worked out again, and a highlight they
	// invalidate moves to the first match (with autoHighlight) or goes.
	#rematch(): void {
		const list = this.#list;
		const query = this.query;
		const match = this.#match;
		const autoHighlight = this.autoHighlightEnabled;
		const queryChanged = this.#lastQuery !== null && this.#lastQuery !== query;
		this.#lastQuery = query;
		if (match === null) {
			this.#result = null;
			if (autoHighlight && this.#items.size > 0) {
				if (queryChanged || list.activeIndex == null) {
					list.setActiveIndex(0);
				}
			} else if (query === "" && queryChanged) {
				list.setActiveIndex(null);
			}
			return;
		}
		const current = this.#result;
		// The items join a moment after the popup opens: matching none would hide each as it joins.
		if (current === null && this.#items.size === 0) {
			return;
		}
		const visible = new Set<FilterItemFacts>();
		let hasNewMatch = current === null;
		for (const item of this.#items) {
			const text = this.#textOf(item);
			if (text != null && match(text, query)) {
				visible.add(item);
				hasNewMatch ||= !current?.visible.has(item);
			}
		}
		const evaluated = new Set(this.#items);
		if (current !== null && !hasNewMatch && current.visible.size === visible.size) {
			// The same items match: they keep their identities and the highlight.
			this.#result = { evaluated, visible: current.visible };
			if (autoHighlight && queryChanged && visible.size > 0) {
				list.setActiveIndex(0);
			}
			return;
		}
		if (autoHighlight && visible.size > 0) {
			list.setActiveIndex(0);
		} else if (current !== null || queryChanged) {
			list.setActiveIndex(null);
		}
		this.#result = { evaluated, visible };
	}

	// The rendered items changed after the list first had them: a highlight whose item moved or
	// went is dropped, or moves to the first item with autoHighlight.
	#elementsChanged(elements: readonly unknown[]): void {
		const previous = this.#lastElements;
		const changed =
			previous === null ||
			previous.length !== elements.length ||
			elements.some((element, index) => element !== previous[index]);
		if (!changed) {
			return;
		}
		this.#lastElements = elements;
		const activeIndex = this.#list.activeIndex;
		if (
			previous === null ||
			// An opening with a key may highlight one of the first items before they are seen here.
			(activeIndex != null && previous.length === 0) ||
			(activeIndex != null &&
				elements[activeIndex] != null &&
				elements[activeIndex] === previous[activeIndex])
		) {
			return;
		}
		this.#list.setActiveIndex(this.autoHighlightEnabled && elements.length > 0 ? 0 : null);
	}

	// 4. Intents
	/** An item joins the list. Returns its leave. Untracked: an item joins from its own effect. */
	join = (item: FilterItemFacts): (() => void) => {
		untrack(() => {
			this.#items.add(item);
			this.#joins += 1;
		});
		return () => {
			this.#items.delete(item);
			this.#texts.delete(item);
			this.#joins += 1;
		};
	};

	/** The user changed the query: the highlight it invalidates goes, unless autoHighlight moves it. */
	edited = (): void => {
		if (!this.#props().autoHighlight) {
			this.#list.setActiveIndex(null);
		}
	};

	// 5. Lifetime
	/**
	 * Matches the items as the query, the match or the items change, and follows the rendered
	 * items. Called once by the owner's `connect()`.
	 */
	connect(): void {
		// The results follow the query, the match, the items joining or leaving, and an item's
		// label changing, hidden or not.
		watch(
			[
				() => this.#props().open,
				() => this.query,
				() => this.#match,
				() => this.autoHighlightEnabled,
				() => this.#joins,
				() => this.#labels(),
			],
			() => this.#rematch(),
		);
		// The rendered items: an opening starts without a previous list. Before the owner's list
		// syncs its selected index for the same items, which then stands.
		watch.pre([() => this.#list.mounted, () => this.#list.elements], ([mounted, elements]) => {
			if (!mounted) {
				this.#lastElements = null;
				return;
			}
			this.#elementsChanged(elements);
		});
	}
}
