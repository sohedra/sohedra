// The wiring every menu item shares: its place in the menu's list, button semantics, closing the menu
// tree on a press, and the menu's keys, which reach only what has focus.
import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { type PressEvent, useButton } from "../../foundation/button/index.js";
import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import {
	attachmentProps,
	isPhone,
	keyFactsOf,
	mergePropsN,
	type LynxTypes,
} from "../../foundation/kernel/index.js";
import { listPopupKeyDown, useListItem } from "../../foundation/list/index.js";
import type { MenuItemWiring, MenuItemWiringOptions } from "./menu-types.js";

/** What a key on the menu's popup or on one of its items does: typing jumps to an item, others move. */
export function menuKeyDown(menu: MenuRootView<LynxTypes>): (event: LynxKeyEvent) => void {
	return (event) => {
		typeaheadKeyDown(menu, event);
		// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
		listPopupKeyDown(menu, event);
	};
}

/** A menu item's shared wiring. `item` is the item's store. Call it once while the item starts. */
export function useMenuItemWiring(
	menu: MenuRootView<LynxTypes>,
	item: MenuItemStore<LynxTypes>,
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
		selected: options().selected,
	}));
	const keyDown = menuKeyDown(menu);

	const onkeydown = (event: LynxKeyEvent) => {
		// A Space typed while typing a name doesn't press the item.
		if (item.keyDown(keyFactsOf(event).key)) makeEventPreventable(event).preventSohedraHandler();
		keyDown(event);
	};
	const ontap = (event: PressEvent) => item.pressed(event);

	return {
		props: mergePropsN([
			listItem.props,
			// A phone sends the page no key.
			isPhone() ? {} : { onkeydown },
			{ ontap },
			attachmentProps(listItem.attach),
		]),
		after: button.after,
	};
}
