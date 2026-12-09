// The state of Menubar, its one part.
import type { MenuRootOrientation } from "../menu/index.js";

/** The orientation of a menubar: the axis its triggers move on. */
export type MenubarOrientation = MenuRootOrientation;

/** The state of Menubar. */
export interface MenubarState {
	/** The orientation of the menubar. */
	orientation: MenubarOrientation;
	/** Whether the menubar is modal. */
	modal: boolean;
	/** Whether any submenu within the menubar is open. */
	hasSubmenuOpen: boolean;
}
