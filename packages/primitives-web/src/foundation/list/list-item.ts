import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";

import { attachCollectionItem } from "../collection/index.js";
import { attachmentProps, mergeProps, type Props, type WebTypes } from "../kernel/index.js";
import { type ListView, useListNavigationItem } from "./list-navigation.js";

/** What an item tells `useListItem`, from its options function. */
export interface ListItemOptions {
	/** The text typeahead matches: the item's text content when unset. */
	readonly label: string | undefined;
}

/**
 * An item's place in its popup list: its element's registration with the list's collection (as
 * an attachment inside `props`), and the focus and pointer moves that move the highlight.
 */
export function useListItem<Metadata>(
	list: ListView,
	options: () => ListItemOptions,
	fixed: { readonly entry: CollectionItem<WebTypes, Metadata> },
): { readonly props: Props } {
	const navigation = useListNavigationItem(list);
	const registration = attachmentProps(attachCollectionItem(fixed.entry, () => options().label));
	return { props: mergeProps(navigation.props, registration) };
}
