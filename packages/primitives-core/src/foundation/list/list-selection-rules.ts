// The pure decisions of a list's selection: how item values compare with the selected value, how
// values and items read as labels and as the strings a form submits.
import { serializeValue } from "../form/form-serialized-value.js";
import type { ItemGroup, LabeledItems, LabeledItem } from "./list-selection-types.js";

function hasOwn(record: object, key: string): boolean {
	return Object.prototype.hasOwnProperty.call(record, key);
}

/** Whether an item's value matches a selected value (the `isItemEqualToValue` prop). */
export type ItemEqualityComparer<Item = unknown, Value = Item> = (
	itemValue: Item,
	selectedValue: Value,
) => boolean;

/** `Object.is`: the comparer when none is given. Compared by identity, so it isn't wrapped. */
export const defaultItemEquality: ItemEqualityComparer = (itemValue, selectedValue) =>
	Object.is(itemValue, selectedValue);

/** Compares with `comparer`, except that `null` and `undefined` only match themselves. */
export function compareItemEquality<Item, Value>(
	itemValue: Item,
	selectedValue: Value,
	comparer: ItemEqualityComparer<Item, Value>,
): boolean {
	if (itemValue == null || selectedValue == null) {
		return Object.is(itemValue, selectedValue);
	}
	return comparer(itemValue, selectedValue);
}

/** Whether the value differs from the initial one: arrays item by item, else by identity. */
export function isSelectedValueDirty(
	currentValue: unknown,
	initialValue: unknown,
	comparer: ItemEqualityComparer,
): boolean {
	if (Array.isArray(currentValue) && Array.isArray(initialValue)) {
		return !(
			currentValue.length === initialValue.length &&
			currentValue.every((itemValue, index) =>
				compareItemEquality(itemValue, initialValue[index], comparer),
			)
		);
	}
	return currentValue !== initialValue;
}

/** Whether `selectedValues` holds `itemValue`. */
export function selectedValueIncludes<Item, Value>(
	selectedValues: readonly Item[] | undefined | null,
	itemValue: Value,
	comparer: ItemEqualityComparer<Value, Item>,
): boolean {
	if (!selectedValues) {
		return false;
	}
	return selectedValues.some(
		(selectedValue) =>
			selectedValue !== undefined && compareItemEquality(itemValue, selectedValue, comparer),
	);
}

/** The index of the item value matching `selectedValue`, or `-1`. Empty slots never match. */
export function findItemIndex<Item, Value>(
	itemValues: readonly Item[] | undefined | null,
	selectedValue: Value,
	comparer: ItemEqualityComparer<Item, Value>,
): number {
	if (!itemValues) {
		return -1;
	}
	for (let index = 0; index < itemValues.length; index += 1) {
		const itemValue = itemValues[index];
		if (itemValue !== undefined && compareItemEquality(itemValue, selectedValue, comparer)) {
			return index;
		}
	}
	return -1;
}

// The default comparer is `Object.is`, so the values can be indexed instead of rescanned for
// every item. A custom comparer may match values that don't hash alike.
function createSelectionMatcher<Item, Value>(
	selectedValues: readonly Value[],
	comparer: ItemEqualityComparer<Item, Value>,
): (itemValue: Item) => boolean {
	if (comparer !== (defaultItemEquality as unknown)) {
		return (itemValue) =>
			selectedValueIncludes(selectedValues, itemValue, comparer as ItemEqualityComparer);
	}
	const index = new Set<unknown>(selectedValues);
	index.delete(undefined);
	// `Set` treats +0 and -0 as equal; `Object.is` does not.
	return (itemValue) =>
		index.has(itemValue) &&
		(itemValue !== 0 || selectedValues.some((value) => Object.is(itemValue, value)));
}

/**
 * The index of the selected item: in multiple mode, the first selected item in rendered order
 * (whatever order the values were added in); else the item matching the value. `null` for none.
 */
export function findSelectionIndex<Item, Value>(
	itemValues: readonly Item[],
	selectedValue: Value | readonly Value[] | null | undefined,
	comparer: ItemEqualityComparer<Item, Value>,
	multiple: boolean,
): number | null {
	// Only treat the value as a list in multiple mode: an array can itself be a single value.
	let index = -1;
	if (multiple && Array.isArray(selectedValue)) {
		const matches = createSelectionMatcher(selectedValue as readonly Value[], comparer);
		for (let at = 0; at < itemValues.length; at += 1) {
			if (at in itemValues && matches(itemValues[at])) {
				index = at;
				break;
			}
		}
	} else {
		index = findItemIndex(itemValues, selectedValue as Value, comparer);
	}
	return index === -1 ? null : index;
}

/** What an open list's selection anchor follows when its items change. */
export interface OpenSelectionFacts {
	/** The item values before the change, and the value the selected index located then. */
	readonly previous: { readonly values: readonly unknown[]; readonly anchor: unknown };
	/** The item values now. */
	readonly values: readonly unknown[];
	/** The value now. */
	readonly value: unknown;
	readonly comparer: ItemEqualityComparer;
	readonly multiple: boolean;
}

/**
 * The value an open list's selected index locates: the value, once an item new at its index holds
 * it (the selected item mounted after the value changed); else the one it located before, so a
 * selection or a value set while open doesn't move the list's navigation.
 */
export function openSelectionAnchor(facts: OpenSelectionFacts): unknown {
	const { previous, values, value, comparer, multiple } = facts;
	const selectsNewItem = values.some(
		(itemValue, index) =>
			(index >= previous.values.length ||
				!compareItemEquality(itemValue, previous.values[index], comparer)) &&
			findSelectionIndex([itemValue], value, comparer, multiple) !== null,
	);
	return selectsNewItem ? value : previous.anchor;
}

/** `selectedValues` without the values matching `itemValue`. */
export function removeItem<Item, Value>(
	selectedValues: readonly Item[],
	itemValue: Value,
	comparer: ItemEqualityComparer<Value, Item>,
): Item[] {
	return selectedValues.filter(
		(selectedValue) => !compareItemEquality(itemValue, selectedValue, comparer),
	);
}

type ToString = ((item: unknown) => string) | undefined;

function isGroup(item: unknown): item is ItemGroup {
	return typeof item === "object" && item != null && Array.isArray((item as ItemGroup).items);
}

/** Whether `items` are groups: a group carries an actual `items` array. */
export function isGroupedItems<Item>(
	items: readonly Item[] | readonly ItemGroup<Item>[] | undefined,
): items is readonly ItemGroup<Item>[] {
	return isGroup(items?.[0]);
}

function isLabeledItem(item: unknown): item is LabeledItem {
	return typeof item === "object" && item !== null && "value" in item && "label" in item;
}

/** Whether every item of `items` is a `{ value, label }`, flat or in groups, so it labels values. */
export function isLabeledItemList(
	items: readonly unknown[],
): items is readonly LabeledItem[] | readonly ItemGroup<LabeledItem>[] {
	return items.every((item) =>
		isGroup(item) ? item.items.every(isLabeledItem) : isLabeledItem(item),
	);
}

// Stops at the first match, so a group after it is never read.
function someLabeledItem(
	items: readonly LabeledItem[] | readonly ItemGroup<LabeledItem>[],
	predicate: (item: LabeledItem) => boolean,
): boolean {
	return isGroupedItems(items)
		? items.some((group) => group.items.some(predicate))
		: items.some(predicate);
}

/** Whether `items` give the `null` value a label (it then replaces the placeholder). */
export function hasNullItemLabel(items: LabeledItems | undefined): boolean {
	if (!Array.isArray(items)) {
		return items != null && "null" in items;
	}
	return someLabeledItem(
		items as readonly LabeledItem[],
		(item) => item != null && item.value == null && item.label != null,
	);
}

/**
 * An item as the trigger shows it: `itemToStringLabel`, its `label`, its `value`, or JSON. A
 * label that is a snippet (a function) has no text, so its item stringifies by its `value`, never as
 * "[object Object]".
 */
export function stringifyAsLabel(item: unknown, itemToStringLabel?: ToString): string {
	if (itemToStringLabel && item != null) {
		return itemToStringLabel(item) ?? "";
	}
	if (item && typeof item === "object") {
		const record = item as Record<string, unknown>;
		if ("label" in record && record.label != null && typeof record.label !== "function") {
			// oxlint-disable-next-line typescript/no-base-to-string -- a label is text or a number
			return String(record.label);
		}
		if ("value" in record) {
			return String(record.value);
		}
	}
	return serializeValue(item);
}

/** An item as a form submits it: `itemToStringValue`, a `{ value, label }`'s value, or JSON. */
export function stringifyAsValue(item: unknown, itemToStringValue?: ToString): string {
	if (itemToStringValue && item != null) {
		return itemToStringValue(item) ?? "";
	}
	if (item && typeof item === "object" && "value" in item && "label" in item) {
		return serializeValue((item as LabeledItem).value);
	}
	return serializeValue(item);
}

/**
 * The label of the selected `value`: `itemToStringLabel`, the value's own `label`, the label
 * `items` give it, else the value as text.
 */
export function resolveSelectedLabel(
	value: unknown,
	items: LabeledItems | undefined,
	itemToStringLabel?: ToString,
): unknown {
	const fallback = () => stringifyAsLabel(value, itemToStringLabel);

	if (itemToStringLabel && value != null) {
		return itemToStringLabel(value);
	}
	// A custom object with an explicit label takes precedence.
	if (value && typeof value === "object" && "label" in value) {
		const label = (value as LabeledItem).label;
		if (label != null) {
			return label;
		}
	}
	// Items as a record of labels by value.
	if (items && !Array.isArray(items)) {
		const record = items as Readonly<Record<string, unknown>>;
		const key = value as string;
		const label = hasOwn(record, key) ? record[key] : undefined;
		return label ?? fallback();
	}
	// Items as an array, flat or grouped; an object without an explicit label matches by `value`.
	if (Array.isArray(items) && (value == null || typeof value !== "object" || "value" in value)) {
		const itemValue =
			value != null && typeof value === "object" ? (value as LabeledItem).value : value;
		let label: unknown;
		someLabeledItem(items as readonly LabeledItem[], (item) => {
			if (item == null || item.value !== itemValue) {
				return false;
			}
			label = item.label;
			return true;
		});
		return label ?? fallback();
	}
	return fallback();
}

/** What decides whether a list's hidden input takes part in forms. */
export interface HiddenInputFacts {
	/** The list is inside a field, which validates through the input. */
	readonly inField: boolean;
	/** The name the input submits under. */
	readonly name: string | undefined;
	/** The `autoComplete` the input asks the browser to fill. */
	readonly autoComplete: string | undefined;
	readonly required: boolean;
}

/**
 * Whether a list's hidden input is needed for a form: to submit, validate or be autofilled.
 * Otherwise it can be an input password managers skip instead of scanning it as a form field.
 */
export function isHiddenInputNeeded(facts: HiddenInputFacts): boolean {
	return facts.inField || Boolean(facts.name) || Boolean(facts.autoComplete) || facts.required;
}

/** The labels of every selected value in order (the part joins them with `, `). */
export function resolveMultipleLabels(
	values: readonly unknown[],
	items: LabeledItems | undefined,
	itemToStringLabel?: ToString,
): unknown[] {
	return values.map((value) => resolveSelectedLabel(value, items, itemToStringLabel));
}

/**
 * The index of the item a text set from outside (autofill, a script) names: the first whose
 * serialized value or label it is, else the first whose rendered label (`labelAt`) it is,
 * ignoring case; `-1` for none.
 */
export function matchItemText(
	text: string,
	values: readonly unknown[],
	strings: {
		readonly itemToStringValue?: ToString;
		readonly itemToStringLabel?: ToString;
		readonly labelAt: (index: number) => string | null | undefined;
	},
): number {
	const lower = text.toLowerCase();
	let match = values.findIndex(
		(candidate) =>
			stringifyAsValue(candidate, strings.itemToStringValue).toLowerCase() === lower ||
			stringifyAsLabel(candidate, strings.itemToStringLabel).toLowerCase() === lower,
	);
	for (let index = 0; index < values.length && match === -1; index += 1) {
		if (strings.labelAt(index)?.toLowerCase() === lower) {
			match = index;
		}
	}
	return match;
}

/** What a list's Value part shows without `children`: its placeholder, or the selected labels. */
export type ListValueDisplay =
	| { readonly placeholder: true }
	| { readonly placeholder: false; readonly labels: readonly unknown[] };

/**
 * What a list's Value part shows without `children`: the placeholder while nothing is selected,
 * unless `items` label the `null` value; else the label of each selected value.
 */
export function resolveValueDisplay(
	value: unknown,
	hasSelectedValue: boolean,
	hasPlaceholder: boolean,
	items: LabeledItems | undefined,
	itemToStringLabel?: ToString,
): ListValueDisplay {
	if (!hasSelectedValue && hasPlaceholder && !hasNullItemLabel(items)) {
		return { placeholder: true };
	}
	const labels = Array.isArray(value)
		? resolveMultipleLabels(value, items, itemToStringLabel)
		: [resolveSelectedLabel(value, items, itemToStringLabel)];
	return { placeholder: false, labels };
}
