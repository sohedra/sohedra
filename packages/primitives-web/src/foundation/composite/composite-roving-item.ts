import type { FocusEventHandler } from "svelte/elements";

import { attachCollectionItem } from "../collection/index.js";
import { attachmentProps, type Props } from "../kernel/index.js";
import type { RovingFocusItemView } from "./composite-types.js";

/**
 * An item of a roving tab stop: its element registers with the tab stop's collection, holds the
 * tab stop while highlighted, and takes the highlight when focus moves into it. `props` go on the
 * item's element.
 */
export function useRovingFocusItem<Metadata>(item: RovingFocusItemView<Metadata>): {
	readonly props: Props;
} {
	const { roving, entry } = item;
	// Focus inside the item counts, as it bubbles.
	const onfocusin: FocusEventHandler<HTMLElement> = () => roving.highlight(entry.index);
	const registration = attachmentProps(attachCollectionItem(entry, () => undefined));
	return {
		get props() {
			return { tabindex: roving.tabIndex(entry.index), onfocusin, ...registration };
		},
	};
}
