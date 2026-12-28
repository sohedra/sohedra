import type { MenuRootView } from "@sohedra/primitives-core/menu";

import type { LynxTypes } from "../../foundation/kernel/index.js";
import { isTriggerPress } from "../../foundation/list/index.js";

/** The menu that holds `menu`, at whatever depth: one press goes on from its trigger to all of them. */
export function topMenu(menu: MenuRootView<LynxTypes>): MenuRootView<LynxTypes> {
	let top = menu;
	while (top.parent.type === "menu") {
		top = top.parent.store;
	}
	return top;
}

/** Whether the mouse press on its way began on the trigger of the menu's tree, up to its tap. */
export const isMenuTriggerPress = (menu: MenuRootView<LynxTypes>): boolean =>
	isTriggerPress(topMenu(menu).popup);
