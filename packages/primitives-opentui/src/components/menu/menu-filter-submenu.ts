// The submenus of filterable menus: the keys that open and close them, and the highlight and focus they
// hand to and fro. A filterable menu's input has focus, never a trigger in its list.

import type { KeyEvent } from "@opentui/core";
import {
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
} from "@sohedra/primitives-core/foundation/collection";
import {
	createChangeEventDetails,
	type Platform,
	REASONS,
	watch,
} from "@sohedra/primitives-core/foundation/kernel";
import {
	menuClosedByKey,
	type MenuFilterMode,
	type MenuRootView,
} from "@sohedra/primitives-core/menu";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import {
	attachmentProps,
	keyFactsOf,
	type OpenTUITypes,
	type Props,
} from "../../foundation/kernel/index.js";
import type { MenuTriggerKeyHandler } from "./menu-types.js";

const triggerKeys = new WeakMap<OpenTUIElement, MenuTriggerKeyHandler>();

/** Lets a filterable menu's input send its keys to a submenu trigger, which has no focus there. */
export function useMenuFilterSubmenuKeys(onKey: MenuTriggerKeyHandler): Props {
	return attachmentProps((element) => {
		triggerKeys.set(element, onKey);
		return () => void triggerKeys.delete(element);
	});
}

/** What a key on `element` does if it is a submenu's trigger. */
export function triggerKeysOf(element: OpenTUIElement | null): MenuTriggerKeyHandler | undefined {
	return element ? triggerKeys.get(element) : undefined;
}

/** A key on the trigger of a filterable submenu: opens it, goes into it, or closes it. Whether it did. */
export function menuFilterSubmenuKeyDown(
	submenu: MenuRootView<OpenTUITypes>,
	trigger: OpenTUIElement,
	event: KeyEvent,
): boolean {
	const { popup, parent } = submenu;
	if (parent.type !== "menu") return false;
	const { key } = keyFactsOf(event);
	if (popup.open && isCrossAxisCloseKey(key, submenu.orientation, submenu.rtl)) {
		closeMenuFilterSubmenu(submenu, event);
		return true;
	}
	if (!isCrossAxisOpenKey(key, parent.store.orientation, submenu.rtl)) return false;
	event.preventDefault();
	event.stopPropagation();
	const input = submenu.filter?.inputElement;
	if (popup.open) {
		if (input) input.focus();
	} else {
		popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event, trigger), {
			eventType: "keydown",
		});
	}
	return true;
}

/** Closes a filterable submenu for the arrow back to its parent. */
export function closeMenuFilterSubmenu(submenu: MenuRootView<OpenTUITypes>, event: KeyEvent): void {
	event.preventDefault();
	event.stopPropagation();
	submenu.popup.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));
}

/**
 * What a submenu of a filterable menu does to its parent's highlight, as no trigger there has focus: it
 * goes as focus enters the submenu, and is back on the trigger once a key closed that. Call it while the
 * Root starts.
 */
export function useMenuFilterSubmenu(
	submenu: MenuRootView<OpenTUITypes>,
	{ tree, focus }: Pick<Platform<OpenTUITypes>, "tree" | "focus">,
): void {
	if (submenu.parent.type !== "menu" || submenu.parent.store.filter === null) return;
	const parent = submenu.parent.store;
	const { popup } = submenu;
	// Focus in the submenu leaves the parent no highlight.
	watch(
		() => popup.open && tree.contains(popup.positionerElement, focus.record.element),
		(isInside) => {
			if (isInside) parent.highlight(null);
		},
		{ lazy: true },
	);
	// A submenu that a key closed gives the highlight back to its trigger.
	watch(
		() => popup.open,
		(isOpen) => {
			if (isOpen || !parent.popup.open || !menuClosedByKey(popup.openChangeReason)) return;
			parent.highlightItem(popup.activeTriggerElement, undefined);
		},
		{ lazy: true },
	);
}

/** Where focus goes as a filterable menu opens: to its input. A submenu that hover opened takes none. */
export function menuFilterInitialFocus(
	menu: MenuRootView<OpenTUITypes>,
	filter: MenuFilterMode<OpenTUITypes>,
) {
	const isHovered =
		menu.parent.type === "menu" && menu.popup.openChangeReason === REASONS.triggerHover;
	return isHovered ? false : filter.inputElement;
}

/** The mouse moved over a filterable menu's popup: its input takes focus, unless a submenu is open. */
export function menuFilterPointerMove(
	menu: MenuRootView<OpenTUITypes>,
	filter: MenuFilterMode<OpenTUITypes>,
	{ tree, focus }: Pick<Platform<OpenTUITypes>, "tree" | "focus">,
): void {
	const { popup } = menu;
	const hasSubmenu = (popup.tree?.children(popup.nodeId) ?? []).length > 0;
	if (hasSubmenu || tree.contains(popup.positionerElement, focus.record.element)) return;
	filter.inputElement?.focus();
}
