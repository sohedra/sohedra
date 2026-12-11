// Combobox's pure decisions: each variant's behavior, filtering items by the query, the filters
// `useFilter` builds, the `createItems()` collection and its labels, the popup's id and focus, the
// chips, list navigation, and the state of the parts that read a value.
import type { TextFilter } from "../../foundation/filter/index.js";
import type { InstantType, KeyFacts } from "../../foundation/kernel/index.js";
import { error } from "../../foundation/kernel/kernel-log.js";
import type { ItemEqualityComparer, ListNavigationProps } from "../../foundation/list/index.js";
import {
	compareItemEquality,
	defaultItemEquality,
	findItemIndex,
	isGroupedItems,
	isSelectedValueDirty,
	stringifyAsLabel,
} from "../../foundation/list/list-selection-rules.js";
import type { Move, MoveInput, MoveModifier } from "../../foundation/move/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type {
	AutocompleteMode,
	ComboboxAutoHighlightMode,
	ComboboxBackdropState,
	ComboboxChipFocus,
	ComboboxChipMove,
	ComboboxInputKeyView,
	ComboboxInputMove,
	ComboboxInputPress,
	ComboboxFilterOptions,
	ComboboxItemCollection,
	ComboboxItemGroup,
	ComboboxItemIndicatorState,
	ComboboxItemList,
	ComboboxPopupState,
	ComboboxPrimitiveValue,
	ComboboxSelectionMode,
	ComboboxVariant,
	CreateComboboxItemsOptions,
	FilterItemToString,
	ItemCollection,
	ComboboxNavigationInput,
	ExternalWindow,
	RejectGroupShapedItems,
	ComboboxItemsData,
} from "./combobox-types.js";

/** How a variant selects: Combobox one value or several, Autocomplete none. */
export function comboboxSelectionMode(
	variant: ComboboxVariant,
	multiple: boolean,
): ComboboxSelectionMode {
	if (variant === "autocomplete") {
		return "none";
	}
	return multiple ? "multiple" : "single";
}

/** `autoHighlight` resolved: `true` highlights after typing. */
export function comboboxAutoHighlight(
	value: boolean | "always" | undefined,
): ComboboxAutoHighlightMode {
	if (value === "always") {
		return "always";
	}
	return value ? "input-change" : false;
}

/** Whether an autocomplete's input shows the highlighted item: `inline` or `both`, not read-only. */
export function autocompleteShowsHighlight(mode: AutocompleteMode, readOnly: boolean): boolean {
	return (mode === "inline" || mode === "both") && !readOnly;
}

/** Whether an autocomplete's items stay unfiltered: in `inline` and `none` modes. */
export function autocompleteStaticItems(mode: AutocompleteMode): boolean {
	return mode === "inline" || mode === "none";
}

/** Why the popup skips its transitions (`data-instant`): a click, or a dismissal. */
export function comboboxInstantType(stored: InstantType): ComboboxPopupState["instant"] {
	return stored === "click" || stored === "dismiss" ? stored : undefined;
}

/** Whether a key or move comes with a modifier held, which the input's keys leave alone. */
export function hasModifier(input: Pick<KeyFacts, MoveModifier>): boolean {
	return input.shiftKey || input.ctrlKey || input.altKey || input.metaKey;
}

/** The move from the input's start to the last chip, or from a chip to the previous one. */
function previousChipMove(rtl: boolean): Move {
	return rtl ? "right" : "left";
}

/** What Enter on Combobox.Input does, after the list navigation's keys. */
export function comboboxInputEnter(
	input: KeyFacts,
	view: ComboboxInputKeyView,
): ComboboxInputPress {
	if (hasModifier(input)) {
		return "ignore";
	}
	if (!view.interactive) {
		// Browsing can highlight an item, and Enter there must not submit the form.
		return view.readOnly && view.open && view.hasHighlight ? "block" : "ignore";
	}
	if (input.composing || !view.open) {
		return "ignore";
	}
	if (view.hasHighlight) {
		return "select";
	}
	// Nothing highlighted: the form may submit.
	return view.inline ? "ignore" : "close";
}

/** What Space on Combobox.Input does: types into a non-empty input, else presses the highlight. */
export function comboboxInputSpace(
	input: KeyFacts,
	view: ComboboxInputKeyView,
): ComboboxInputPress {
	if (hasModifier(input) || !view.interactive || input.composing || !view.open || view.hasText) {
		return "ignore";
	}
	return view.hasHighlight ? "select" : "block";
}

/** What a move on Combobox.Input does, after the list navigation's keys. */
export function comboboxInputMove(input: MoveInput, view: ComboboxInputKeyView): ComboboxInputMove {
	if (hasModifier(input) || !view.interactive) {
		return "ignore";
	}
	if (input.move === "first" || input.move === "last") {
		return "caret";
	}
	const chips = view.chips;
	const towardChips = input.move === previousChipMove(view.rtl) && view.caretAtStart;
	return towardChips && chips !== null && chips > 0 && view.selectedCount > 0
		? "to-chips"
		: "ignore";
}

/** What a move on a chip does: the arrows along the chips, and the vertical ones to the popup. */
export function comboboxChipMove(move: Move, rtl: boolean): ComboboxChipMove {
	if (move === previousChipMove(rtl)) {
		return "previous";
	}
	if (move === previousChipMove(!rtl)) {
		return "next";
	}
	return move === "up" || move === "down" ? "open" : "none";
}

/** The chip focus moves to after `move` on the chip at `index` of `count`; `index` to stay. */
export function chipFocusAfterMove(
	move: ComboboxChipMove,
	index: number,
	count: number,
): ComboboxChipFocus {
	switch (move) {
		case "previous":
			return index > 0 ? index - 1 : undefined;
		case "next":
			return index < count - 1 ? index + 1 : undefined;
		case "open":
			return undefined;
		case "none":
			return index;
	}
}

/** Where focus lands once the chip at `index` is removed, or `undefined` for the input. */
export function getIndexAfterChipRemoval(index: number, chipCount: number): number | undefined {
	const next = index >= chipCount - 1 ? chipCount - 2 : index;
	return next >= 0 ? next : undefined;
}

/** The popup's default id when the input is inside it. */
export function getComboboxPopupId(rootId: string | null | undefined): string | undefined {
	return rootId == null ? undefined : `${rootId}-popup`;
}

/**
 * The query a keyboard or pointer highlight follows its item under when the results refresh: the
 * selected label while an outside input shows it, else the query; `null` while not listed.
 */
export function comboboxListQuery(facts: {
	readonly listed: boolean;
	readonly showsLabel: boolean;
	readonly selectedLabel: string;
	readonly query: string;
}): string | null {
	if (!facts.listed) {
		return null;
	}
	return facts.showsLabel ? facts.selectedLabel : facts.query;
}

/**
 * The index an item registers at: its `index` prop, else, in a virtualized list, its place among
 * the filtered values (`-1` leaves it out). `undefined`: its place in document order.
 */
export function comboboxItemIndex(facts: {
	readonly index: number | undefined;
	readonly virtualized: boolean;
	readonly value: unknown;
	readonly filteredValues: readonly unknown[];
	readonly isItemEqualToValue: ItemEqualityComparer;
}): number | undefined {
	if (facts.index !== undefined || !facts.virtualized) {
		return facts.index;
	}
	return findItemIndex(facts.filteredValues, facts.value ?? null, facts.isItemEqualToValue);
}

/**
 * Whether the selection is the one a keyboard or pointer highlight was made with: an automatic
 * move proposing the same selection's new index then leaves the user's highlight alone.
 */
export function comboboxSelectionKept(
	previous: unknown,
	current: unknown,
	multiple: boolean,
	comparer: ItemEqualityComparer,
): boolean {
	if (Object.is(previous, current)) {
		return true;
	}
	return multiple
		? !isSelectedValueDirty(current, previous, comparer)
		: compareItemEquality(current, previous, comparer);
}

/**
 * How a combobox's list is navigated: the input keeps focus while the highlight moves (virtual
 * focus), arrows wrap unless an automatic highlight would come straight back, and an opening
 * highlights the selected item unless the user typed, or an autocomplete highlights nothing.
 */
export function comboboxListNavigation(facts: ComboboxNavigationInput): ListNavigationProps {
	const noOpeningHighlight =
		facts.queryChanged || (facts.mode === "none" && facts.autoHighlight === false);
	return {
		enabled: !facts.disabled,
		virtual: true,
		loop: facts.loopFocus,
		allowEscape: facts.loopFocus && facts.autoHighlight === false,
		focusItemOnOpen: noOpeningHighlight ? false : "auto",
		focusItemOnHover: facts.highlightItemOnHover,
		resetOnPointerLeave: !facts.keepHighlight,
		// In a grid, Left and Right move along a row once an item is highlighted; before that they
		// stay the input's caret keys. Up and Down move across rows.
		orientation: facts.grid && facts.highlighted ? "horizontal" : "vertical",
		triggerOrientation: "vertical",
		// A typeable input keeps Home and End for its caret.
		homeEnd: facts.inputInsidePopup,
		gridRowOf: facts.grid ? facts.gridRowOf : undefined,
		rtl: facts.rtl,
		selectedIndex: facts.selectedIndex,
	};
}

/** The default filter: an item matches when its label contains the query. */
export function createCollatorItemFilter(filter: TextFilter, itemToString?: FilterItemToString) {
	return (item: unknown, query: string): boolean => {
		if (item == null) {
			return false;
		}
		return filter.contains(item, query, itemToString);
	};
}

/**
 * A single-selection filter: everything matches while the query is the selected value's label
 * (the input shows the selection, surrounding spaces aside), else an item matches when its label
 * contains the query.
 */
export function createSingleSelectionCollatorFilter(
	filter: TextFilter,
	itemToString?: FilterItemToString,
	selectedValue?: unknown,
) {
	return (item: unknown, query: string): boolean => {
		if (item == null) {
			return false;
		}
		if (!query) {
			return true;
		}
		const selectedToString = itemToString?.selected ?? itemToString;
		const selected =
			selectedValue != null ? stringifyAsLabel(selectedValue, selectedToString).trim() : "";
		const trimmed = query.trim();
		if (selected && filter.contains(selected, trimmed) && selected.length === trimmed.length) {
			return true;
		}
		return filter.contains(item, query, itemToString);
	};
}

/**
 * Combobox's `useFilter` over a text filter: `contains` is selection-aware for a single
 * combobox (the query that equals the selected label matches every item).
 */
export function createComboboxFilter(
	filter: TextFilter,
	options: ComboboxFilterOptions = {},
): TextFilter {
	const { multiple = false, value } = options;
	const contains: TextFilter["contains"] = (item, query, itemToString) => {
		const toString = itemToString as FilterItemToString | undefined;
		if (multiple) {
			return createCollatorItemFilter(filter, toString)(item, query);
		}
		return createSingleSelectionCollatorFilter(filter, toString, value)(item, query);
	};
	return { ...filter, contains };
}

/** The `items` prop as a flat or grouped list; anything but an array gives no items. */
export function itemList(items: unknown): ComboboxItemList | undefined {
	return Array.isArray(items) ? items : undefined;
}

/** The leaf items of flat or grouped `items`. */
export function flattenItems<Item>(
	items: readonly Item[] | readonly ComboboxItemGroup<Item>[] | undefined,
): readonly Item[] {
	if (!items) {
		return [];
	}
	return isGroupedItems(items) ? items.flatMap((group) => group.items) : items;
}

/**
 * The items that match `query` (all of them for an empty query), at most `limit` of them across
 * groups (`-1`: no limit). Groups keep their fields and lose the items that don't match; a group
 * left empty is dropped.
 */
export function filterComboboxItems(
	items: ComboboxItemList,
	query: string,
	matches: (item: unknown, query: string) => boolean,
	limit: number,
): ComboboxItemList {
	const take = (source: readonly unknown[], remaining: number): unknown[] => {
		const taken: unknown[] = [];
		for (const item of source) {
			if (taken.length >= remaining) {
				break;
			}
			if (query === "" || matches(item, query)) {
				taken.push(item);
			}
		}
		return taken;
	};
	if (isGroupedItems(items)) {
		const groups: ComboboxItemGroup[] = [];
		let count = 0;
		for (const group of items) {
			const remaining = limit > -1 ? limit - count : Infinity;
			if (remaining <= 0) {
				break;
			}
			const taken = take(group.items, remaining);
			if (taken.length > 0) {
				groups.push({ ...group, items: taken });
				count += taken.length;
			}
		}
		return groups;
	}
	if (query === "" && limit === -1) {
		return items;
	}
	return take(items, limit > -1 ? limit : Infinity);
}

/** The window over `filteredItems`, whose items `itemToValue` projects to values. */
export function createExternalWindow(
	filteredItems: ComboboxItemList,
	itemToValue: (item: unknown) => unknown,
): ExternalWindow {
	const flat = flattenItems(filteredItems);
	const values = flat.map(itemToValue);
	let valueToItem: Map<unknown, unknown> | null = null;
	return {
		values,
		findItem(value, isEqual) {
			if (valueToItem === null) {
				valueToItem = new Map();
				for (let index = 0; index < values.length; index += 1) {
					if (!valueToItem.has(values[index])) {
						valueToItem.set(values[index], flat[index]);
					}
				}
			}
			return findCollectionItem(valueToItem, value, isEqual);
		},
	};
}

/** The item of `valueToItem` whose derived value matches `itemValue`. */
function findCollectionItem<Item, Value>(
	valueToItem: ReadonlyMap<Value, Item>,
	itemValue: Value,
	isEqual: ItemEqualityComparer,
): Item | undefined {
	const exact = valueToItem.get(itemValue);
	if (exact !== undefined || isEqual === defaultItemEquality) {
		return exact;
	}
	for (const [derived, item] of valueToItem) {
		if (compareItemEquality(derived, itemValue, isEqual)) {
			return item;
		}
	}
	return undefined;
}

/** Whether `items` is a `createItems()` collection rather than an array. */
export function isItemCollection(items: unknown): items is ItemCollection {
	return items != null && !Array.isArray(items);
}

/**
 * Creates a collection for the root's `items` prop. Values and labels are derived on first use.
 * Accepts a flat item array or an array of groups; `getValue` and `getLabel` receive items, not
 * groups. Items can't have an `items` array property, which marks a group, and the data must not
 * contain nullish entries.
 */
export function createComboboxItems<Item, Value extends ComboboxPrimitiveValue>(
	data: (ComboboxItemsData<Item> & RejectGroupShapedItems<Item>) | undefined,
	options: CreateComboboxItemsOptions<Item, Value>,
): ComboboxItemCollection<Item, Value> {
	const { getValue, getLabel } = options;
	// The data's flat or grouped shape, which the parameter's type guards states as conditions.
	const source: ItemCollection<Item, Value>["data"] = data;
	let valueToItem: Map<Value, Item> | null = null;

	// Indexes the data lazily, so the accessors never run at creation.
	function derived(): Map<Value, Item> {
		if (valueToItem === null) {
			const map = new Map<Value, Item>();
			for (const item of flattenItems(source)) {
				if (item == null) {
					continue;
				}
				const value = getValue(item);
				// The first item wins, so a duplicated value resolves to one stable label.
				if (!map.has(value)) {
					map.set(value, item);
				} else {
					error(
						`Two items passed to createItems() derived the value ${stringifyAsLabel(value)}, so selection and label`,
						"resolution cannot tell them apart: the first item wins the label and every item carrying",
						"the value renders as selected. Return a unique value from `getValue`.",
					);
				}
			}
			valueToItem = map;
		}
		return valueToItem;
	}

	const collection: ItemCollection<Item, Value> = {
		// Passed through: data that hasn't loaded stays the absence of items, not an empty list.
		data: source,
		value(item) {
			return getValue(item);
		},
		hasValue(itemValue, isEqual) {
			return findCollectionItem(derived(), itemValue, isEqual) !== undefined;
		},
		itemLabel: getLabel,
		label(itemValue, isEqual, fallback) {
			const item = findCollectionItem(derived(), itemValue, isEqual);
			if (item !== undefined) {
				return getLabel(item);
			}
			return stringifyAsLabel(itemValue, fallback as ((item: unknown) => string) | undefined);
		},
	};
	return collection;
}

/**
 * The Popup's initial focus: its `initialFocus` prop, else none while the input is outside the
 * popup (the input keeps focus), else the kind's default.
 */
export function comboboxInitialFocus<Target>(
	initialFocus: Target | undefined,
	inputInsidePopup: boolean,
): Target | false | undefined {
	if (initialFocus !== undefined) {
		return initialFocus;
	}
	return inputInsidePopup ? undefined : false;
}

/**
 * The Popup's final focus: its `finalFocus` prop, else back to the trigger while the input is
 * inside the popup, else nowhere (the input kept focus).
 */
export function comboboxFinalFocus<Target>(
	finalFocus: Target | null | undefined,
	inputInsidePopup: boolean,
): Target | boolean {
	return finalFocus ?? inputInsidePopup;
}

/** The ItemIndicator part's state: its item's selection, and where its exit transition is. */
export function comboboxItemIndicatorState(
	selected: boolean,
	transitionStatus: TransitionStatus,
): ComboboxItemIndicatorState {
	return { selected, transitionStatus };
}

/** The Backdrop part's state: whether the popup is open, and where its transition is. */
export function comboboxBackdropState(
	open: boolean,
	transitionStatus: TransitionStatus,
): ComboboxBackdropState {
	return { open, transitionStatus };
}
