import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";
import { useRenderer } from "@sohedra/svelte-opentui";

import { type PressEvent, useButton } from "../../foundation/button/index.js";
import { textOf } from "../../foundation/collection/index.js";
import { useFilterItem } from "../../foundation/filter/index.js";
import { onMouseArrival } from "../../foundation/hover/index.js";
import {
	attachmentProps,
	isDragged,
	keyFactsOf,
	mergePropsN,
	type OpenTUITypes,
} from "../../foundation/kernel/index.js";
import { pressItem, useItemPress, useListItem } from "../../foundation/list/index.js";
import { MenuFilterGroupContext } from "./menu-context.js";
import type { MenuItemWiring, MenuItemWiringOptions } from "./menu-types.js";

/**
 * The wiring every menu item shares: its place in the menu's list, button semantics, and closing the menu
 * tree on a press. `item` is the item's store. Call it once while the item starts.
 */
export function useMenuItemWiring(
	menu: MenuRootView<OpenTUITypes>,
	item: MenuItemStore<OpenTUITypes>,
	options: () => MenuItemWiringOptions,
): MenuItemWiring {
	const { entry } = item;
	const renderer = useRenderer();
	const listItem = useListItem(
		menu,
		() => ({ disabled: item.disabled, label: options().label, tabIndex: item.tabIndex }),
		{ entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		item: true,
	}));
	/** The item's name: its `label`, else the text it shows. */
	const shownText = () => {
		// Boundary: an attached element has its renderable.
		const box = (entry.element?.renderable ?? null) as Renderable | null;
		return options().label ?? (box ? textOf(box) : undefined);
	};
	const itemPress = useItemPress(() => ({ disabled: item.disabled }));
	// A filterable menu's input has focus: Enter in it presses the highlighted item.
	const { filter } = menu;
	const kept = useFilterItem(filter?.matches, {
		text: shownText,
		group: MenuFilterGroupContext.getOr(null),
		retained: () => options().isRetained ?? false,
	});
	const isVisible = $derived(kept.isMatched || (options().isRetained ?? false));

	const onKeyDown = (event: KeyEvent) => {
		// A Space typed while typing a name doesn't press the item.
		if (item.keyDown(keyFactsOf(event).key)) {
			event.preventDefault();
		}
	};
	const onPress = (event: PressEvent) => item.pressed(event);
	/** The mouse on another item closes the menu's other submenus. */
	function onMouseMove(event: MouseEvent) {
		onMouseArrival(entry.element, event, () => item.hovered(entry.element));
	}
	// All an item hears of a press that began elsewhere and is dragged onto it.
	function onMouseOver(event: MouseEvent) {
		if (isDragged(renderer, event)) {
			onMouseMove(event);
		}
	}
	/** A press that began on a trigger was released on the item: held for a moment, it is a click. */
	function onMouseDrop(event: MouseEvent) {
		const { element } = entry;
		const release = { x: event.x, y: event.y, button: event.button, mac: false };
		if (event.button !== 0 || !element || !item.released(release)) return;
		element.focus();
		pressItem(element, event);
	}

	return {
		props: mergePropsN([
			listItem.props,
			{
				onKeyDown: filter ? undefined : onKeyDown,
				onPress,
				onMouseMove,
				onMouseOver,
				onMouseDrop,
			},
			attachmentProps(listItem.attach, itemPress.attach),
		]),
		after: [itemPress.after, button.after, filter ? { focusable: false } : undefined],
		get isMatched() {
			return kept.isMatched;
		},
		get isVisible() {
			return isVisible;
		},
	};
}
