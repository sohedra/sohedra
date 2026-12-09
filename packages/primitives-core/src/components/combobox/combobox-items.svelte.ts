import { localeTextFilter, type TextFilter } from "../../foundation/filter/index.js";
import type { LocaleService } from "../../foundation/kernel/index.js";
import {
	isGroupedItems,
	isLabeledItemList,
	type ItemEqualityComparer,
	type LabeledItems,
	stringifyAsLabel,
} from "../../foundation/list/index.js";
import {
	createCollatorItemFilter,
	createExternalWindow,
	type ExternalWindow,
	filterComboboxItems,
	flattenItems,
	isItemCollection,
	itemList,
} from "./combobox-rules.js";
import type {
	ComboboxFilterFunction,
	ComboboxItemsProps,
	ComboboxItemList,
	FilterItemToString,
	ItemCollection,
} from "./combobox-types.js";

type ToString = ((value: unknown) => string) | undefined;

/** What the items read from their combobox. The names are the combobox store's own. */
export interface ComboboxItemsView {
	readonly isItemEqualToValue: ItemEqualityComparer;
	/** The filter the variant resolved: `null` lets every item through, `undefined` the default. */
	readonly filter: ComboboxFilterFunction | null | undefined;
	/** The query items are filtered with. */
	readonly filterQuery: string;
	/** Whether the query only shows the single selection's label, so nothing is filtered out. */
	readonly bypassFiltering: boolean;
	/** The selected value. */
	readonly value: unknown;
}

/** What the items are given once, by their combobox. */
export interface ComboboxItemsDeps {
	/** The platform's locale service, which the default filter's collator comes from. */
	readonly locale: LocaleService;
}

const EMPTY: readonly unknown[] = Object.freeze([]);

/**
 * A combobox's `items`: the array or its `createItems()` collection, how values are labelled, the
 * filter, and the filtered items and their values, which the list renders and navigates.
 */
export class ComboboxItems {
	// 1. Inputs
	readonly #props: () => ComboboxItemsProps;
	readonly #view: ComboboxItemsView;
	readonly #locale: LocaleService;

	// 3. State. `$derived.by` because the inputs are assigned in the constructor.
	/** The `createItems()` collection given as `items`, if any. */
	readonly collection: ItemCollection | null = $derived.by(() => {
		const items = this.#props().items;
		if (!isItemCollection(items)) {
			return null;
		}
		if (typeof items.label !== "function") {
			throw new Error(
				"Sohedra: The `items` prop received an object that is not a collection, so its items " +
					"cannot be read. Pass an array of items, an array of groups with items, or the result " +
					"of `createItems()`.",
			);
		}
		return items;
	});
	/** The items' data, flat or grouped. */
	readonly data: ComboboxItemList | undefined = $derived.by(() =>
		this.collection ? this.collection.data : itemList(this.#props().items),
	);
	/** The items that label values (`{ value, label }`s), for a value shown outside a collection. */
	readonly labeledItems: LabeledItems | undefined = $derived.by(() => {
		const data = this.collection ? undefined : this.data;
		return data && isLabeledItemList(data) ? data : undefined;
	});
	/** Whether the Root has `items` (their data loaded). */
	readonly hasItems: boolean = $derived.by(() => this.data !== undefined);
	/** Whether the app filters the items itself (`filteredItems`). */
	readonly hasFilteredItemsProp: boolean = $derived.by(
		() => this.#props().filteredItems !== undefined,
	);
	/** Whether the items are groups. */
	readonly grouped: boolean = $derived.by(() => isGroupedItems(this.data));
	/** Text matching through the locale's collator. */
	readonly textFilter: TextFilter = $derived.by(() =>
		localeTextFilter(this.#locale, this.#props().locale),
	);
	readonly #itemToValue: ((item: unknown) => unknown) | null = $derived.by(() => {
		const collection = this.collection;
		// A nullish entry (data with a hole) is passed through, never handed to `getValue`.
		return collection ? (item: unknown) => (item == null ? item : collection.value(item)) : null;
	});
	readonly #externalWindow: ExternalWindow | undefined = $derived.by(() => {
		const filtered = this.#props().filteredItems;
		const itemToValue = this.#itemToValue;
		return filtered && itemToValue ? createExternalWindow(filtered, itemToValue) : undefined;
	});
	/**
	 * Labels a value: the collection's data first, then the current external window, then
	 * `itemToStringLabel`.
	 */
	readonly itemToStringLabel: ToString = $derived.by(() => {
		const collection = this.collection;
		const fallback = this.#props().itemToStringLabel;
		if (!collection) {
			return fallback;
		}
		const window = this.#externalWindow;
		const isEqual = this.#view.isItemEqualToValue;
		return (value: unknown) =>
			collection.label(value, isEqual, (unresolved) => {
				const external = window?.findItem(unresolved, isEqual);
				if (external != null) {
					return collection.itemLabel(external);
				}
				return stringifyAsLabel(unresolved, fallback);
			});
	});
	/** Labels a source item for filtering. */
	readonly filterItemToString: FilterItemToString | undefined = $derived.by(() => {
		const collection = this.collection;
		if (!collection) {
			return this.#props().itemToStringLabel;
		}
		const label = this.itemToStringLabel;
		return Object.assign((item: unknown) => collection.itemLabel(item), {
			selected: (value: unknown) => stringifyAsLabel(value, label),
		});
	});
	/** The filter: `null` lets every item through, else the variant's or the label filter. */
	readonly #filter: ComboboxFilterFunction = $derived.by(() => {
		const filter = this.#view.filter;
		if (filter === null) {
			return () => true;
		}
		return filter ?? createCollatorItemFilter(this.textFilter, this.filterItemToString);
	});
	// Whether `filteredItems` is ignored while the input only shows the selection.
	readonly #ignoreExternalFiltering: boolean = $derived.by(() => {
		if (!this.hasItems || !this.hasFilteredItemsProp || !this.#view.bypassFiltering) {
			return false;
		}
		const collection = this.collection;
		return !collection || collection.hasValue(this.#view.value, this.#view.isItemEqualToValue);
	});
	/** The items to render: flat or grouped, filtered by the query and limited. */
	readonly filteredItems: ComboboxItemList = $derived.by(() => {
		const external = this.#props().filteredItems;
		if (external && !this.#ignoreExternalFiltering) {
			return external;
		}
		const data = this.data;
		if (!data) {
			return EMPTY;
		}
		const filter = this.#filter;
		const toString = this.filterItemToString;
		return filterComboboxItems(
			data,
			this.#view.filterQuery,
			(item, query) => filter(item, query, toString),
			this.#props().limit ?? -1,
		);
	});
	/** The filtered items flattened across groups, as their selection values. */
	readonly filteredValues: readonly unknown[] = $derived.by(() => {
		const window = this.#externalWindow;
		if (window && this.filteredItems === this.#props().filteredItems) {
			return window.values;
		}
		const flat = flattenItems(this.filteredItems);
		const itemToValue = this.#itemToValue;
		return itemToValue ? flat.map(itemToValue) : flat;
	});

	/** Pure: reads no context. */
	constructor(props: () => ComboboxItemsProps, view: ComboboxItemsView, deps: ComboboxItemsDeps) {
		this.#props = props;
		this.#view = view;
		this.#locale = deps.locale;
	}

	/** Labels a value as the input shows it. */
	label(value: unknown): string {
		return stringifyAsLabel(value, this.itemToStringLabel);
	}
}
