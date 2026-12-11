// The state of Menubar, its one part.
import type { PlatformTypes, Scheduler, OrderService } from "../../foundation/kernel/index.js";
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

/** The Menubar props the store reads. */
export interface MenubarStoreProps {
	/** The menubar element's id: the root owner id of its menus. */
	readonly id: string;
	/** Whether an open menu locks the page scroll and blocks pointer input outside the menubar. */
	readonly modal: boolean | undefined;
	/** Whether the whole menubar ignores user interaction. */
	readonly disabled: boolean | undefined;
	/** The axis the triggers move on. */
	readonly orientation: MenubarOrientation | undefined;
	/** Whether the arrows wrap around the ends. */
	readonly loopFocus: boolean | undefined;
}

/** What a menubar is given once, from around it. */
export interface MenubarStoreDeps<T extends PlatformTypes> {
	/** Times the hand-over between menus. */
	readonly scheduler: Scheduler;
	/** Orders the triggers as the document does. */
	readonly order: OrderService<T>;
	/** Whether the text runs right to left: Left and Right swap. */
	readonly rtl: () => boolean;
}
