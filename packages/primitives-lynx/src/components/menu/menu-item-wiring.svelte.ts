import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuItemStore, MenuRootView } from "@sohedra/primitives-core/menu";
import { type LynxKeyEvent, type LynxMouseEvent, systemInfo } from "@sohedra/svelte-lynx";

import { type PressEvent, useButton } from "../../foundation/button/index.js";
import {
	attachmentProps,
	isPhone,
	keyFactsOf,
	mergePropsN,
	RIGHT_BUTTON,
	type LynxTypes,
} from "../../foundation/kernel/index.js";
import {
	tapItem,
	useItemPress,
	useListItem,
	useListItemMouse,
} from "../../foundation/list/index.js";
import { MenuFilterGroupContext } from "./menu-context.js";
import { mouseArrived, mouseLeft, mousePressed } from "./menu-mouse.js";
import { isMenuTriggerPress } from "./menu-press.js";
import type { MenuItemWiring, MenuItemWiringOptions } from "./menu-types.js";

/**
 * The wiring every menu item shares: its place in the menu's list, button semantics, closing the menu tree
 * on a press, and what the mouse does on it. `item` is the item's store. Call it once while the item starts.
 */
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

	// The popup hears the key after the item.
	const onkeydown = (event: LynxKeyEvent) => {
		// A Space typed while typing a name doesn't press the item, nor does a key on a menu on its way out,
		// which has the focus until it is gone.
		if (item.keyDown(keyFactsOf(event).key) || !menu.popup.open) {
			makeEventPreventable(event).preventSohedraHandler();
		}
	};
	const ontap = (event: PressEvent) => item.pressed(event);
	const arrive = (answer: () => void) =>
		mouseArrived(menu, entry.element, () => {
			// The menu's other submenus close.
			item.hovered(entry.element);
			answer();
		});
	/** One press goes on from the menu's trigger to an item, and so does a context menu's right click on macOS. */
	function onmouseup(event: LynxMouseEvent) {
		const { element } = entry;
		const { pageX: x, pageY: y, button } = event;
		const isRightClick = menu.contextMenu !== null && button === RIGHT_BUTTON;
		if (!element || !(isMenuTriggerPress(menu) || isRightClick)) return;
		const release = { x, y, button, mac: systemInfo.platform === "macOS" };
		if (item.released(release)) {
			tapItem(element, event);
		}
	}

	return {
		props: mergePropsN([
			listItem.props,
			useListItemMouse(menu, entry, arrive),
			// A phone sends the page no key, and has no mouse.
			isPhone()
				? {}
				: {
						onkeydown,
						onmousedown: () => mousePressed(entry.element),
						onmouseup,
						onmouseleave: () => mouseLeft(entry.element),
					},
			{ ontap },
			attachmentProps(listItem.attach, itemPress.attach, (element) => () => mouseLeft(element)),
		]),
		after: [itemPress.after, button.after, filter ? { focusable: false } : undefined],
		get isMatched() {
			return isMatched;
		},
		get isVisible() {
			return isVisible;
		},
	};
}
