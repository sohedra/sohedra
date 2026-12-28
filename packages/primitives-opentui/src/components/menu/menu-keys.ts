import type { KeyEvent } from "@opentui/core";
import type { MenuRootView } from "@sohedra/primitives-core/menu";

import { typeaheadKeyDown } from "../../foundation/collection/index.js";
import type { OpenTUITypes } from "../../foundation/kernel/index.js";
import { listPopupKeyDown } from "../../foundation/list/index.js";

/** What a key in the menu's popup does, wherever focus is in it: typing jumps to an item, others move. */
export function menuPopupKeyDown(menu: MenuRootView<OpenTUITypes>, event: KeyEvent): void {
	// A Space presses what has focus, or nothing, but in a name being typed.
	if (event.name !== "space" || menu.typing) {
		typeaheadKeyDown(menu, event);
	}
	// Also for a key that typed: the list learns that the keys lead, and scrolls to what they find.
	listPopupKeyDown(menu, event);
	// A menubar's menus, submenus included, hand it the keys they leave.
	if (!event.propagationStopped) {
		menu.keyRelay?.(event);
	}
}
