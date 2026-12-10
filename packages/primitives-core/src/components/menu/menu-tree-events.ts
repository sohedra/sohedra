import { Emitter, type PlatformTypes } from "../../foundation/kernel/index.js";
import type { PopupTree } from "../../foundation/popup-base/index.js";
import type { MenuTreeEventMap } from "./menu-types.js";

// One map for every platform: a tree's emitter is made for that tree's platform types.
const EVENTS = new WeakMap<object, unknown>();

/**
 * The events the menus of `tree` share: a menu opening closes its siblings and a closing parent its
 * submenus, an item hovered closes other branches, an item pressed closes the whole tree. Other
 * popups in the tree send none.
 */
export function menuTreeEvents<T extends PlatformTypes>(
	tree: PopupTree<T>,
): Emitter<MenuTreeEventMap<T>> {
	const found = EVENTS.get(tree) as Emitter<MenuTreeEventMap<T>> | undefined;
	if (found) {
		return found;
	}
	const events = new Emitter<MenuTreeEventMap<T>>();
	EVENTS.set(tree, events);
	return events;
}
