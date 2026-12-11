// Stand-ins for a list's items and keys: a list whose items' facts the test gives, and a key press.
import type { ItemFacts, NavigableList } from "../../src/foundation/collection/index.js";
import type { KeyFacts } from "../../src/foundation/kernel/index.js";

/** An item as a test describes it: its label, and each fact that isn't `false`. */
export interface ListItem {
	readonly label: string;
	readonly disabled?: boolean;
	readonly hidden?: boolean;
	readonly nativelyDisabled?: boolean;
}

/** The facts of `item` as the platform reports them. */
export function itemFacts(item: ListItem): ItemFacts {
	return {
		label: item.label,
		disabled: item.disabled ?? false,
		hidden: item.hidden ?? false,
		nativelyDisabled: item.nativelyDisabled ?? false,
	};
}

/** A list of `items` as navigation and typeahead read it. */
export function navigableList(items: readonly ListItem[]): NavigableList {
	return {
		size: items.length,
		facts: (index) => {
			const item = items[index];
			return item && itemFacts(item);
		},
	};
}

/** A press of `key`, with no modifier held and no composition unless `modifiers` say so. */
export function keyInput(key: string, modifiers: Partial<KeyFacts> = {}): KeyFacts {
	return {
		key,
		shiftKey: false,
		ctrlKey: false,
		altKey: false,
		metaKey: false,
		composing: false,
		...modifiers,
	};
}
