import { isCrossAxisCloseKey } from "@sohedra/primitives-core/foundation/collection";
import type { FilterKeyAction } from "@sohedra/primitives-core/foundation/filter";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuFilterMode, MenuRootView } from "@sohedra/primitives-core/menu";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../../foundation/button/index.js";
import type { FilterInputView } from "../../foundation/filter/index.js";
import { keyFactsOf, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
import { listTriggerKeyDown, pressItem } from "../../foundation/list/index.js";
import { MenuRootContext } from "./menu-context.js";
import { closeMenuFilterSubmenu, triggerKeysOf } from "./menu-filter-submenu.js";

/** The menu a filter part sits in and its filter; it throws outside one wrapped in Menu.FilterProvider. */
export function useMenuFilterPart(part: string): {
	menu: MenuRootView<LynxTypes>;
	filter: MenuFilterMode<LynxTypes>;
} {
	const menu = MenuRootContext.getOr(null);
	const filter = menu?.filter ?? null;
	if (menu === null || filter === null) {
		throw new Error(
			`Sohedra: <Menu.${part}> must be placed in a menu wrapped in <Menu.FilterProvider>.`,
		);
	}
	return { menu, filter };
}

const highlighted = (menu: MenuRootView<LynxTypes>) =>
	menu.activeIndex === null ? null : menu.collection.elementAt(menu.activeIndex);

/** The menu's filter as its text field reads it: a key's meaning depends on the highlighted item too. */
export function menuFilterInputView(
	menu: MenuRootView<LynxTypes>,
	filter: MenuFilterMode<LynxTypes>,
): FilterInputView {
	return {
		query: filter.query,
		modality: filter.modality,
		edit: filter.edit,
		inputFocused: filter.inputFocused,
		setInputElement: filter.setInputElement,
		keyAction: (input, hasText, caret) =>
			filter.keyAction(input, {
				hasText,
				highlightOpensSubmenu: triggerKeysOf(highlighted(menu)) !== undefined,
				caretAtStart: caret.atStart,
				caretAtEnd: caret.atEnd,
			}),
	};
}

/** Does what the key `event` on the input asks of the menu, whose items never have focus. */
export function menuFilterAction(
	menu: MenuRootView<LynxTypes>,
	action: FilterKeyAction,
	event: PressEvent | LynxEvent,
): void {
	const input = menu.filter?.inputElement;
	if (!input) return;
	const item = highlighted(menu);
	if (action === "activate") {
		// The keyboard's confirm key presses as Enter does, with an event of its own.
		// Boundary: only a key's event has a `key`.
		if ("key" in event) triggerKeysOf(item)?.(event as LynxKeyEvent);
		if (item) pressItem(item, event as PressEvent);
		return;
	}
	if (action === "close") {
		close(menu);
		return;
	}
	if (action === "block" || action === "ignore") return;
	// Boundary: every other action comes of a key.
	const key = event as LynxKeyEvent;
	if (action === "enter-list") {
		const index = firstEnabled(menu, keyFactsOf(key).key === "ArrowDown");
		if (index !== null) menu.highlight(index, "keyboard", key);
		return;
	}
	const isSubmenu = menu.parent.type === "menu";
	if (action !== "edit" && isSubmenu) {
		if (isCrossAxisCloseKey(keyFactsOf(key).key, menu.orientation, menu.rtl)) {
			closeMenuFilterSubmenu(menu, key);
			return;
		}
	}
	if (action === "submenu") {
		triggerKeysOf(item)?.(key);
	} else {
		// One that types only tells the list that the keys lead.
		listTriggerKeyDown(menu, input, key);
	}
}

/** An arrow on the trigger of the open menu does what it does in the input. */
export function menuFilterArrow(menu: MenuRootView<LynxTypes>, key: LynxKeyEvent): void {
	const { filter } = menu;
	if (!filter) return;
	const caret = { atStart: false, atEnd: false };
	const view = menuFilterInputView(menu, filter);
	menuFilterAction(menu, view.keyAction(keyFactsOf(key), filter.query.shown !== "", caret), key);
}

/** Shift+Tab closes the menu and returns focus to what opened it: a submenu, to its parent's input. */
function close(menu: MenuRootView<LynxTypes>): void {
	const { popup, parent } = menu;
	const target =
		(parent.type === "menu" ? menu.returnFocusTarget : undefined) ?? popup.activeTriggerElement;
	const details = createChangeEventDetails<typeof REASONS.focusOut, {}, LynxTypes>(
		REASONS.focusOut,
		undefined,
	);
	popup.setOpen(false, details);
	if (target && !details.isCanceled) lynxPlatform.focus.focus(target);
}

/** The menu's first item that isn't disabled, or its last. */
function firstEnabled({ collection }: MenuRootView<LynxTypes>, isFirst: boolean): number | null {
	const indices = collection.elements.map((_, index) => index);
	if (!isFirst) indices.reverse();
	return indices.find((index) => !collection.facts(index)?.disabled) ?? null;
}
