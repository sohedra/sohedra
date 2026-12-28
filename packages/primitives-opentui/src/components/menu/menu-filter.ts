import type { InputRenderable, KeyEvent } from "@opentui/core";
import { isCrossAxisCloseKey } from "@sohedra/primitives-core/foundation/collection";
import { type FilterKeyAction, isTypingKey } from "@sohedra/primitives-core/foundation/filter";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuFilterMode, MenuRootView } from "@sohedra/primitives-core/menu";

import type { PressEvent } from "../../foundation/button/index.js";
import type { FilterInputView } from "../../foundation/filter/index.js";
import { keyFactsOf, type OpenTUITypes } from "../../foundation/kernel/index.js";
import { listTriggerKeyDown, pressItem } from "../../foundation/list/index.js";
import { MenuRootContext } from "./menu-context.js";
import { closeMenuFilterSubmenu, triggerKeysOf } from "./menu-filter-submenu.js";

/** The menu a filter part sits in and its filter; it throws outside one wrapped in Menu.FilterProvider. */
export function useMenuFilterPart(part: string): {
	menu: MenuRootView<OpenTUITypes>;
	filter: MenuFilterMode<OpenTUITypes>;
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

const highlighted = (menu: MenuRootView<OpenTUITypes>) =>
	menu.activeIndex === null ? null : menu.collection.elementAt(menu.activeIndex);

/** The menu's filter as its text field reads it: a key's meaning depends on the highlighted item too. */
export function menuFilterInputView(
	menu: MenuRootView<OpenTUITypes>,
	filter: MenuFilterMode<OpenTUITypes>,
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
	menu: MenuRootView<OpenTUITypes>,
	action: FilterKeyAction,
	event: PressEvent,
): void {
	const input = menu.filter?.inputElement;
	if (!input) return;
	const item = highlighted(menu);
	if (action === "activate") {
		// A submenu highlights its first item for the key that opens it.
		if ("name" in event) triggerKeysOf(item)?.(event);
		if (item) pressItem(item, event);
		return;
	}
	if (action === "close") {
		close(menu);
		return;
	}
	if (action === "block" || action === "ignore") return;
	// Boundary: every other action comes of a key.
	const key = event as KeyEvent;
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
	// A menubar's menus hand it the keys they leave.
	if (action !== "edit" && !key.defaultPrevented) menu.keyRelay?.(key);
}

/**
 * A key on another control in a filterable menu's popup, which that left: focus goes back to the input, and
 * the key does there what it does on it.
 */
export function menuFilterPopupKeyDown(menu: MenuRootView<OpenTUITypes>, event: KeyEvent): void {
	const input = menu.filter?.inputElement;
	const goesOn = event.name === "tab" && !event.shift;
	if (!input || event.defaultPrevented || goesOn) return;
	input.focus();
	// Boundary: the element is an `<input>`. OpenTUI gives the key to what had focus alone.
	const field = input.renderable as InputRenderable;
	// A disabled one took no focus, and hears no key.
	if (!field.focused) return;
	field.onKeyDown?.(event);
	if (!event.defaultPrevented) field.handleKeyPress(event);
}

/**
 * A key on the trigger of an open filterable menu, whose input has the keyboard: an arrow up or down and a
 * letter go there. Returns whether it was such a key.
 */
export function menuFilterTriggerKeyDown(
	menu: MenuRootView<OpenTUITypes>,
	event: KeyEvent,
): boolean {
	if (!menu.filter || !menu.popup.open || menu.parent.type === "menubar") return false;
	const facts = keyFactsOf(event);
	if (facts.key !== "ArrowUp" && facts.key !== "ArrowDown" && !isTypingKey(facts)) return false;
	menuFilterPopupKeyDown(menu, event);
	return true;
}

/** Shift+Tab closes the menu and returns focus to what opened it: a submenu, to its parent's input. */
function close(menu: MenuRootView<OpenTUITypes>): void {
	const { popup, parent } = menu;
	const target =
		(parent.type === "menu" ? menu.returnFocusTarget : undefined) ?? popup.activeTriggerElement;
	const details = createChangeEventDetails<typeof REASONS.focusOut, {}, OpenTUITypes>(
		REASONS.focusOut,
		undefined,
	);
	popup.setOpen(false, details);
	if (target && !details.isCanceled) target.focus();
}

/** The menu's first item that isn't disabled, or its last. */
function firstEnabled({ collection }: MenuRootView<OpenTUITypes>, isFirst: boolean): number | null {
	const indices = collection.elements.map((_, index) => index);
	if (!isFirst) indices.reverse();
	return indices.find((index) => !collection.facts(index)?.disabled) ?? null;
}
