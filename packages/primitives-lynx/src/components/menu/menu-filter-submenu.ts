// The submenus of filterable menus: the keys that open and close them, and the highlight and focus they
// hand to and fro. A filterable menu's input has focus, never a trigger in its list.

import {
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
	isMainAxisKey,
} from "@sohedra/primitives-core/foundation/collection";
import {
	createChangeEventDetails,
	type Platform,
	REASONS,
	watch,
} from "@sohedra/primitives-core/foundation/kernel";
import { menuClosedByKey, type MenuRootView } from "@sohedra/primitives-core/menu";
import type { LynxElement, LynxKeyEvent } from "@sohedra/svelte-lynx";

import {
	attachmentProps,
	keyFactsOf,
	lynxPlatform,
	type LynxTypes,
	type Props,
	takeKey,
} from "../../foundation/kernel/index.js";
import type { MenuTriggerKeyHandler } from "./menu-types.js";

const triggerKeys = new WeakMap<LynxElement, MenuTriggerKeyHandler>();

/** Lets a filterable menu's input send its keys to a submenu trigger, which has no focus there. */
export function useMenuFilterSubmenuKeys(onKey: MenuTriggerKeyHandler): Props {
	return attachmentProps((element) => void triggerKeys.set(element, onKey));
}

/** What a key on `element` does if it is a submenu's trigger. */
export function triggerKeysOf(element: LynxElement | null): MenuTriggerKeyHandler | undefined {
	return element ? triggerKeys.get(element) : undefined;
}

/** A key on the trigger of a filterable submenu: opens it, goes into it, or closes it. */
export function menuFilterSubmenuKeyDown(
	submenu: MenuRootView<LynxTypes>,
	trigger: LynxElement,
	event: LynxKeyEvent,
): void {
	const { popup, parent } = submenu;
	if (parent.type !== "menu") return;
	const { key } = keyFactsOf(event);
	if (popup.open && isCrossAxisCloseKey(key, submenu.orientation, submenu.rtl)) {
		closeMenuFilterSubmenu(submenu, event);
		return;
	}
	if (!isCrossAxisOpenKey(key, parent.store.orientation, submenu.rtl)) return;
	const input = submenu.filter?.inputElement;
	if (!popup.open) {
		popup.setOpen(true, createChangeEventDetails(REASONS.listNavigation, event, trigger), {
			eventType: "keydown",
		});
	} else if (input) {
		lynxPlatform.focus.focus(input);
	}
}

/** Closes a filterable submenu for the arrow back to its parent, which steps on if it moves by that arrow. */
export function closeMenuFilterSubmenu(
	submenu: MenuRootView<LynxTypes>,
	event: LynxKeyEvent,
): void {
	const { popup, parent } = submenu;
	const trigger = popup.activeTriggerElement;
	// The parent's popup may hear the key next, and would close too.
	takeKey(event);
	popup.setOpen(false, createChangeEventDetails(REASONS.listNavigation, event));
	if (popup.open || parent.type !== "menu") return;
	const { key } = keyFactsOf(event);
	if (isMainAxisKey(key, parent.store.orientation)) {
		parent.store.stepHighlight(trigger, key, event);
	}
}

/**
 * What a submenu of a filterable menu does to its parent's highlight, as no trigger there has focus: it
 * goes as focus enters the submenu, and is back on the trigger once a key closed that, unless the key moved
 * it on. Call it while the Root starts.
 */
export function useMenuFilterSubmenu(
	submenu: MenuRootView<LynxTypes>,
	{ tree, focus }: Pick<Platform<LynxTypes>, "tree" | "focus">,
): void {
	if (submenu.parent.type !== "menu" || submenu.parent.store.filter === null) return;
	const parent = submenu.parent.store;
	const { popup } = submenu;
	// Focus in the submenu leaves the parent no highlight.
	watch(
		() => popup.open && tree.contains(popup.positionerElement, focus.record.element),
		(isInside) => {
			if (isInside) {
				parent.highlight(null);
			}
		},
		{ lazy: true },
	);
	// A submenu that a key closed gives the highlight back to its trigger.
	watch(
		() => popup.open,
		(isOpen) => {
			if (isOpen || !parent.popup.open || !menuClosedByKey(popup.openChangeReason)) return;
			if (parent.activeIndex === null) {
				parent.highlightItem(popup.activeTriggerElement, undefined);
			}
		},
		{ lazy: true },
	);
}
