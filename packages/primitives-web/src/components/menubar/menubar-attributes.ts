// Menubar's styling hooks: the data attributes it renders, and how its state maps to them.
import type { MenubarState } from "@sohedra/primitives-core/menubar";

import type { StateAttributesMapping } from "../../foundation/kernel/index.js";

/** Menubar's data attributes. */
export const MenubarDataAttributes = {
	/** Present when the corresponding menubar is modal. */
	modal: "data-modal",
	/** Indicates the orientation of the menubar. */
	orientation: "data-orientation",
	/** Present when any submenu within the menubar is open. */
	hasSubmenuOpen: "data-has-submenu-open",
} as const;

/** Menubar state: `data-has-submenu-open` while a menu is open. */
export const menubarStateMapping: StateAttributesMapping<MenubarState> = {
	hasSubmenuOpen: (value) => (value ? { [MenubarDataAttributes.hasSubmenuOpen]: "" } : null),
};
