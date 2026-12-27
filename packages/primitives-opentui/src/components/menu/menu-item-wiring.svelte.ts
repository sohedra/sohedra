// The wiring every menu item shares: its place in the menu's list, button semantics, closing the menu
// tree on a press, and the menu's keys, which reach only what has focus.
import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";

import { type PressEvent, useButton } from "../../foundation/button/index.js";
import { textOf, typeaheadKeyDown } from "../../foundation/collection/index.js";
import { onMouseArrival } from "../../foundation/hover/index.js";
import {
	attachmentProps,
	keyFactsOf,
	mergePropsN,
	type OpenTUITypes,
} from "../../foundation/kernel/index.js";
import { listPopupKeyDown, useItemPress, useListItem } from "../../foundation/list/index.js";
import { MenuFilterGroupContext } from "./menu-context.js";
import type { MenuItemWiring, MenuItemWiringOptions } from "./menu-types.js";

/** What a key on the menu's popup or on one of its items does: typing jumps to an item, others move. */
export function menuKeyDown(menu: MenuRootView<OpenTUITypes>): (event: KeyEvent) => void {
	return (event) => {
		typeaheadKeyDown(menu, event);
		// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
		listPopupKeyDown(menu, event);
		// A menubar's menus, submenus included, hand it the keys they leave.
		if (!event.defaultPrevented) menu.keyRelay?.(event);
	};
}

/** A menu item's shared wiring. `item` is the item's store. Call it once while the item starts. */
export function useMenuItemWiring(
	menu: MenuRootView<OpenTUITypes>,
	item: MenuItemStore<OpenTUITypes>,
	options: () => MenuItemWiringOptions,
): MenuItemWiring {
	const { entry } = item;
	const listItem = useListItem(
		menu,
		() => ({ disabled: item.disabled, label: options().label, tabIndex: item.tabIndex }),
		{ entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		composite: true,
	}));
	/** The item's name: its `label`, else the text it shows. */
	const shownText = () => {
		// Boundary: an attached element has its renderable.
		const box = (entry.element?.renderable ?? null) as Renderable | null;
		return options().label ?? (box ? textOf(box) : undefined);
	};
	const itemPress = useItemPress(() => ({ disabled: item.disabled }));
	// In a filterable menu the item renders while the query keeps it, by its name, which is kept while it
	// is filtered out. The input has focus: Enter in it presses the highlighted item.
	const { filter } = menu;
	const facts = {
		text: shownText,
		group: MenuFilterGroupContext.getOr(null),
		retained: () => options().isRetained ?? false,
	};
	if (filter) {
		// Keeps the item in the filter's matches while it is mounted.
		$effect(() => filter.matches.join(facts));
	}
	const isMatched = $derived(filter === null || filter.matches.isVisible(facts));
	const isVisible = $derived(isMatched || facts.retained());
	const keyDown = menuKeyDown(menu);

	const onKeyDown = (event: KeyEvent) => {
		// A Space typed while typing a name doesn't press the item.
		if (item.keyDown(keyFactsOf(event).key)) makeEventPreventable(event).preventSohedraHandler();
		keyDown(event);
	};
	const onPress = (event: PressEvent) => item.pressed(event);

	return {
		props: mergePropsN([
			listItem.props,
			{
				onKeyDown: filter ? undefined : onKeyDown,
				onPress,
				// The mouse on another item closes the menu's other submenus.
				onMouseMove: (event: MouseEvent) =>
					onMouseArrival(entry.element, event, () => item.hovered(entry.element)),
			},
			attachmentProps(listItem.attach, itemPress.attach),
		]),
		after: filter ? [itemPress.after, button.after, { focusable: false }] : button.after,
		get isMatched() {
			return isMatched;
		},
		get isVisible() {
			return isVisible;
		},
	};
}
