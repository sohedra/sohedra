import type { MouseEvent, Renderable } from "@opentui/core";
import type { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachCollectionItem } from "../collection/index.js";
import { isMouseCrossing, onMouseArrival } from "../hover/index.js";
import {
	followPress,
	isDragged,
	isMouseOver,
	type OpenTUITypes,
	skipInTabOrder,
	startPress,
	usePlatform,
} from "../kernel/index.js";
import type { ListItem, ListItemOptions, ListView } from "./list-types.js";

/** Whether the mouse is on `element`. Boundary: an item is a box. */
const isOn = (element: OpenTUIElement, event: MouseEvent) =>
	isMouseOver(event, element.renderable as Renderable);

/**
 * An item's place in its popup list: its box registers with the list's items, and focus on it and the
 * mouse over it highlight it. The mouse leaving it, other than to another item, clears the highlight.
 */
export function useListItem<Metadata>(
	list: ListView,
	options: () => ListItemOptions,
	fixed: { readonly entry: CollectionItem<OpenTUITypes, Metadata> },
): ListItem {
	const { entry } = fixed;
	const renderer = useRenderer();
	const { focus, events } = usePlatform();
	const register = attachCollectionItem(entry, options);

	/** Whether the mouse moved over the item: OpenTUI sends `out` for one that was only placed under it. */
	let isEntered = false;

	// Not on `over`: OpenTUI sends that also when a key scrolled the list under a mouse at rest.
	function onMouseMove(event: MouseEvent) {
		isEntered = true;
		onMouseArrival(entry.element, event, () => {
			list.listNavigation.itemPointerMove(entry.index, event);
		});
	}
	// Dragged from here onto another item, the mouse moves the highlight instead of selecting text.
	function onMouseDown(event: MouseEvent) {
		if (event.button === 0) startPress(renderer, event);
	}
	// All an item hears of a press that began elsewhere and is dragged onto it.
	function onMouseOver(event: MouseEvent) {
		if (isDragged(renderer, event)) onMouseMove(event);
	}
	const onMouseDrag = (event: MouseEvent) => followPress(renderer, event);
	function onMouseOut(event: MouseEvent) {
		followPress(renderer, event);
		if (isMouseCrossing(entry.element)) return;
		if (entry.element && isOn(entry.element, event)) return;
		if (!isEntered) return;
		isEntered = false;
		const intoItem = list.collection.elements.some((item) => isOn(item, event));
		const left = list.listNavigation.itemPointerLeave({ touch: false, intoItem }, event);
		const { popupElement } = list.popup;
		// Focus goes back to the popup only from an item: an input in the popup keeps it.
		const isOnItem = list.collection.elements.some((item) => focus.record.within(item));
		if (left && isOnItem) popupElement?.focus();
	}

	return {
		props: { onMouseDown, onMouseMove, onMouseOver, onMouseDrag, onMouseOut },
		attach(element) {
			register(element);
			// Boundary: an attached box has its renderable.
			const renderable = element.renderable as Renderable;
			const onFocused = () => list.listNavigation.itemFocus(entry.index, events.none());
			renderable.on("focused", onFocused);
			// The list is one stop for Tab: its highlighted item.
			const keepInOrder = skipInTabOrder(renderable, () => options().tabIndex !== 0);
			return () => {
				renderable.off("focused", onFocused);
				keepInOrder();
			};
		},
	};
}
