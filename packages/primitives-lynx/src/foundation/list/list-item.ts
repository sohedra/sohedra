import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import type { LynxElement, LynxEvent } from "@sohedra/svelte-lynx";

import { attachCollectionItem } from "../collection/index.js";
import { isPhone, type LynxTypes, useFocusRecord } from "../kernel/index.js";
import { isAskedFocus } from "./list-navigation.js";
import type { ListItem, ListItemOptions, ListView } from "./list-types.js";

/**
 * An item's place in its popup list: its element registers with the list's items, and focus on it
 * highlights it.
 */
export function useListItem<Metadata>(
	list: ListView,
	options: () => ListItemOptions,
	fixed: { readonly entry: CollectionItem<LynxTypes, Metadata> },
): ListItem {
	const { entry } = fixed;
	const record = useFocusRecord();
	const register = attachCollectionItem(entry, options);

	function onfocus(event: LynxEvent) {
		record.props.onfocus(event);
		if (isAskedFocus(event.currentTarget)) return;
		list.listNavigation.itemFocus(entry.index, event);
	}

	return {
		// A phone focuses no view.
		props: isPhone() ? {} : { onfocus, onblur: record.props.onblur },
		attach: (element: LynxElement) => register(element),
	};
}
