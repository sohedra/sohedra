import { closest } from "../kernel/index.js";

// The data attributes a popup's focus, portal, dismiss and trigger wiring find elements by.
/** Marks the element a focus manager focuses inside a positioned wrapper. */
export const FOCUSABLE_ATTRIBUTE = "data-sohedra-focusable";
/** Says which side of its popup a focus guard sits on: `inside` or `outside`. */
export const FOCUS_GUARD_TYPE_ATTRIBUTE = "data-type";
/** Marks a tab stop a focus manager set on its popup, which it may change again. */
export const POPUP_TABINDEX_ATTRIBUTE = "data-tabindex";
/** Marks a portal node. */
export const PORTAL_ATTRIBUTE = "data-sohedra-portal";
/** Marks a trigger that opens its popup on click. */
export const CLICK_TRIGGER_IDENTIFIER = "data-sohedra-click-trigger";
/** Marks a menu's popup with its root menu's id: a nested popup finds the menu tree it is in. */
export const ROOT_OWNER_ATTRIBUTE = "data-rootownerid";
/** The marker on elements outside an open popup: outside presses on later-injected nodes pass. */
export const INERT_MARKER = "data-sohedra-inert";

/** Props that make the popup element focusable by the focus manager, but not by Tab. */
export const FOCUSABLE_POPUP_PROPS = { tabindex: -1, [FOCUSABLE_ATTRIBUTE]: "" };

/** The id of the menu tree the popup holding `target` belongs to, if any. */
export function rootOwnerIdOf(target: Element | null): string | null {
	return closest(target, `[${ROOT_OWNER_ATTRIBUTE}]`)?.getAttribute(ROOT_OWNER_ATTRIBUTE) ?? null;
}
