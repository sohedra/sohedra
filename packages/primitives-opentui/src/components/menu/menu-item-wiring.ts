// The wiring every menu item shares: its place in the menu's list, button semantics, closing the menu
// tree on a press, and the menu's keys, which reach only what has focus.
import type { KeyEvent, MouseEvent } from "@opentui/core";
import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";

import { type PressEvent, useButton } from "../../foundation/button/index.js";
import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import { onMouseArrival } from "../../foundation/hover/index.js";
import {
	attachmentProps,
	keyFactsOf,
	mergePropsN,
	type OpenTUITypes,
} from "../../foundation/kernel/index.js";
import { listPopupKeyDown, useListItem } from "../../foundation/list/index.js";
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
				onKeyDown,
				onPress,
				// The mouse on another item closes the menu's other submenus.
				onMouseMove: (event: MouseEvent) =>
					onMouseArrival(entry.element, event, () => item.hovered(entry.element)),
			},
			attachmentProps(listItem.attach),
		]),
		after: button.after,
	};
}
