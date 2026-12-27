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
import { listPopupKeyDown, useItemPress, useListItem } from "../../foundation/list/index.js";
import { MenuFilterGroupContext } from "./menu-context.js";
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
	const itemPress = useItemPress(() => ({ disabled: item.disabled }));
	// In a filterable menu the item renders while the query keeps it, by its name, which is kept while it
	// is filtered out. The input has focus: Enter in it presses the highlighted item.
	const { filter } = menu;
	const facts = {
		text: () => options().label,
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
			isPhone() || filter ? {} : { onkeydown },
			{ ontap },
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
